'use strict';
// Zvuk: odkud bereme rytmus a jak ho čteme.
// Ke zvuku YouTube přehrávače se stránka nedostane (běží z jiné domény), proto rytmus
// posloucháme mikrofonem, ze sdíleného zvuku vlastní záložky, nebo si ho v demu vymyslíme.
//
// Každý snímek Zvuk.krok(dt) vrací stav R:
//   bpm, faze (0..1 do dalšího úderu), uder (právě teď úder taktu), pocetUderu,
//   energie (0..1 hlasitost vůči poslední době), nastup (zaznamenaný nástup zvuku), sila (0..1),
//   ticho (hudba nehraje: žádné doby ani nástupy, scéna se uklidní)
const Zvuk = (() => {
  const VZOREK = 0.01;   // obálka nástupů po 10 ms
  const HISTORIE = 6;    // kolik sekund obálky bere odhad tempa
  const MIN_BPM = 70, MAX_BPM = 180;
  const TICHO_DB = -55;  // pod touhle hlasitostí (dBFS) je ticho
  const TICHO_PO = 0.7;  // ticho se vyhlásí až po chvíli, aby ho nespustila pauza ve skladbě
  const BEZ_NASTUPU = 3; // tolik sekund bez jediného nástupu je taky ticho

  const R = {
    zdroj: 'demo', bpm: 120, faze: 0, uder: false, pocetUderu: 0,
    energie: 0, nastup: false, sila: 0, ticho: false,
  };
  let tichoCas = 0, jeTicho = false, casovaData = null;
  let hlukDb = -90;          // hluk pozadí (v místnosti s mikrofonem)
  let prehravacStoji = false; // YouTube pauza / konec: ticho bez ohledu na zdroj

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  let citlivost = 0.5;
  let ctx = null, analyser = null, stream = null, spektrum = null, predchozi = null;
  let podlaha = 0.1, strop = 0.3;            // pohyblivé meze hlasitosti
  const fluxy = [];                          // poslední ~1 s nástupové funkce (adaptivní práh)
  let odNastupu = 1;
  const obalka = new Float32Array(Math.round(HISTORIE / VZOREK));
  let obalkaI = 0, obalkaPlna = false, akum = 0, doOdhadu = 0;
  let kandidat = 0, kandidatPocet = 0;
  let rucneDo = 0;                           // po ťukání tempa chvíli nepřepisovat odhadem
  let demoFaze = 0, demoCas = 0;
  const tapy = [];
  let priKonci = null;

  async function pripoj(typ) {
    odpoj();
    if (typ === 'demo') { R.zdroj = 'demo'; return; }
    const bezUprav = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    let s;
    if (typ === 'mic') {
      s = await navigator.mediaDevices.getUserMedia({ audio: bezUprav });
    } else {
      // Firefox (a Safari) zvuk záložky nesdílí vůbec, jen obraz.
      if (/firefox/i.test(navigator.userAgent) || !navigator.mediaDevices.getDisplayMedia) {
        throw new Error('Tenhle prohlížeč zvuk záložky nesdílí. Otevři stránku v Chrome nebo Edge, nebo vyber Mikrofon.');
      }
      s = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: { ...bezUprav, suppressLocalAudioPlayback: false },
        // Bez preferCurrentTab: ten by v dialogu nabídl jen tuhle kartu a hudba
        // z jiné karty (YouTube vedle) by vybrat nešla.
        selfBrowserSurface: 'include', surfaceSwitching: 'include', systemAudio: 'include',
      });
      if (!s.getAudioTracks().length) {
        s.getTracks().forEach(t => t.stop());
        throw new Error('Ve sdílení chybí zvuk. V záložce „Karta Chrome“ vyber kartu, kde hraje hudba, a zapni „Sdílet také zvuk karty“.');
      }
    }
    ctx = ctx || new AudioContext();
    await ctx.resume();
    stream = s;
    const zdroj = ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks()));
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -10;
    zdroj.connect(analyser);
    spektrum = new Uint8Array(analyser.frequencyBinCount);
    casovaData = new Float32Array(analyser.fftSize);
    predchozi = new Float32Array(analyser.frequencyBinCount);
    R.zdroj = typ;
    s.getAudioTracks().forEach(t => t.addEventListener('ended', () => {
      if (stream !== s) return;
      odpoj();
      R.zdroj = 'demo';
      if (priKonci) priKonci();
    }));
  }

  function odpoj() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (analyser) analyser.disconnect();
    stream = null; analyser = null;
    fluxy.length = 0;
  }

  // Jeden snímek ze skutečného zvuku. Vrací hodnotu nástupové funkce.
  function rozeber(dt) {
    analyser.getByteFrequencyData(spektrum);
    const hzNaBin = ctx.sampleRate / analyser.fftSize;
    const basDo = Math.max(2, Math.round(160 / hzNaBin));
    const stredDo = Math.round(4000 / hzNaBin);
    const vysDo = Math.min(spektrum.length - 1, Math.round(12000 / hzNaBin));
    let bas = 0, stred = 0, vys = 0, fluxBas = 0, fluxStred = 0;
    for (let i = 1; i <= vysDo; i++) {
      const v = spektrum[i] / 255;
      const d = v - predchozi[i];
      predchozi[i] = v;
      if (i <= basDo) { bas += v; if (d > 0) fluxBas += d; }
      else if (i <= stredDo) { stred += v; if (d > 0) fluxStred += d; }
      else vys += v;
    }
    bas /= basDo; stred /= (stredDo - basDo); vys /= (vysDo - stredDo);
    // Kopák je v basech, virbl ve středech: basy váží víc.
    const o = fluxBas / basDo + 0.5 * fluxStred / (stredDo - basDo);

    // Hlasitost vůči poslední době: podlaha rychle dolů / pomalu nahoru, strop naopak.
    const e = bas * 0.5 + stred * 0.35 + vys * 0.15;
    podlaha += (e - podlaha) * (e < podlaha ? Math.min(1, dt * 2) : dt * 0.02);
    strop += (e - strop) * (e > strop ? Math.min(1, dt * 8) : dt * 0.05);
    R.energie = clamp((e - podlaha) / Math.max(0.08, strop - podlaha));

    // Nástup: nástupová funkce nad průměrem + k směrodatných odchylek poslední sekundy.
    fluxy.push(o);
    if (fluxy.length > 60) fluxy.shift();
    let prumer = 0;
    for (const f of fluxy) prumer += f;
    prumer /= fluxy.length;
    let rozptyl = 0;
    for (const f of fluxy) rozptyl += (f - prumer) ** 2;
    const odchylka = Math.sqrt(rozptyl / fluxy.length);
    const prah = prumer + (2.2 - citlivost * 1.6) * odchylka + 0.004;

    // Absolutní hlasitost z časového průběhu: v tichu adaptivní práh chytá šum, proto brána.
    analyser.getFloatTimeDomainData(casovaData);
    let suma = 0;
    for (const s of casovaData) suma += s * s;
    const db = 10 * Math.log10(suma / casovaData.length + 1e-12);
    // Hluk pozadí: rychle dolů, pomalu nahoru, ale nahoru jen když nejsou slyšet nástupy.
    // Jinak by se během dlouhé hudby vyšplhal k její hlasitosti a uprostřed skladby by bylo „ticho“.
    if (db < hlukDb) hlukDb += (db - hlukDb) * Math.min(1, dt * 3);
    else if (odNastupu > 1.5) hlukDb += (db - hlukDb) * dt * 0.05;
    const slysim = db > TICHO_DB && db > hlukDb + 8;

    odNastupu += dt;
    if (slysim && o > prah && odNastupu > 0.15) {
      R.nastup = true;
      R.sila = clamp((o - prah) / (prah + 1e-6));
      odNastupu = 0;
    }
    jeTicho = !slysim || odNastupu > BEZ_NASTUPU;
    return o;
  }

  // Demo: vymyšlený rytmus, aby šla animace ladit i bez hudby.
  // Každých 64 dob je 8 dob ticha (jako mezera mezi skladbami).
  let demoDoba = 0;
  function demo(dt) {
    demoCas += dt;
    demoFaze += dt * R.bpm / 60;
    const ticho = demoDoba % 64 >= 56;
    let o = 0.02 * Math.random();
    if (demoFaze >= 1) {
      demoFaze -= Math.floor(demoFaze);
      demoDoba++;
      if (!ticho) {
        o = 1;
        R.nastup = true;
        R.sila = 0.6 + 0.4 * Math.random();
      }
    }
    const fraze = (demoCas * R.bpm / 60 / 32) % 1;   // 32 dob: zesílení a zeslabení
    R.energie = ticho ? 0 : clamp(0.25 + 0.55 * Math.sin(fraze * Math.PI) ** 2 + 0.2 * Math.exp(-demoFaze * 6));
    jeTicho = ticho;
    return o;
  }

  function odhadniTempo() {
    const delka = obalka.length;
    const N = obalkaPlna ? delka : obalkaI;
    const zacatek = obalkaPlna ? obalkaI : 0;
    const x = new Float32Array(N);
    let prumer = 0;
    for (let i = 0; i < N; i++) { x[i] = obalka[(zacatek + i) % delka]; prumer += x[i]; }
    prumer /= N;
    let c0 = 0;
    for (let i = 0; i < N; i++) { x[i] -= prumer; c0 += x[i] * x[i]; }
    if (c0 < 1e-9) return;
    c0 /= N;

    const minLag = Math.round(60 / MAX_BPM / VZOREK);
    const maxLag = Math.round(60 / MIN_BPM / VZOREK);
    const ac = new Float32Array(2 * maxLag + 2);
    for (let lag = minLag - 1; lag < ac.length && lag < N; lag++) {
      let s = 0;
      for (let i = lag; i < N; i++) s += x[i] * x[i - lag];
      ac[lag] = s / (N - lag);
    }
    // Skóre: autokorelace + polovina na dvojnásobné periodě, mírně upřednostnit kolem 120 BPM
    // (jinak se snadno chytí polovičního nebo dvojnásobného tempa).
    let nej = -Infinity, nejLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      const bpm = 60 / (lag * VZOREK);
      const vaha = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.7) ** 2);
      const skore = (ac[lag] + 0.5 * ac[2 * lag]) * vaha;
      if (skore > nej) { nej = skore; nejLag = lag; }
    }
    // Zpřesnění mezi vzorky (parabola přes sousedy).
    const a = ac[nejLag - 1], b = ac[nejLag], c = ac[nejLag + 1];
    const posun = (a - 2 * b + c) !== 0 ? clamp(0.5 * (a - c) / (a - 2 * b + c), -0.5, 0.5) : 0;
    const nove = clamp(60 / ((nejLag + posun) * VZOREK), MIN_BPM, MAX_BPM);
    const jistota = b / c0;
    if (jistota < 0.1 || rucneDo > 0) return;

    if (Math.abs(nove - R.bpm) / R.bpm < 0.05) {
      R.bpm += (nove - R.bpm) * 0.3;
    } else {
      if (kandidat && Math.abs(nove - kandidat) / kandidat < 0.05) kandidatPocet++;
      else { kandidat = nove; kandidatPocet = 1; }
      if (kandidatPocet >= 3) { R.bpm = nove; kandidatPocet = 0; }
    }
  }

  function krok(dt) {
    R.uder = false;
    R.nastup = false;
    rucneDo = Math.max(0, rucneDo - dt);
    const o = analyser ? rozeber(dt) : demo(dt);
    if (prehravacStoji) { jeTicho = true; R.nastup = false; }

    akum += dt;
    while (akum >= VZOREK) {
      akum -= VZOREK;
      obalka[obalkaI] = o;
      obalkaI = (obalkaI + 1) % obalka.length;
      if (obalkaI === 0) obalkaPlna = true;
    }
    doOdhadu -= dt;
    if (analyser && doOdhadu <= 0 && (obalkaPlna || obalkaI > 300)) {
      doOdhadu = 0.5;
      odhadniTempo();
    }

    // Ticho: po chvíli bez zvuku se doby přestanou počítat. První nástup ho hned ukončí
    // a rovnou udělá dobu, aby se rytmus chytil od prvního tónu.
    tichoCas = jeTicho && !R.nastup ? tichoCas + dt : 0;
    const bylTicho = R.ticho;
    R.ticho = tichoCas > (prehravacStoji ? 0.2 : TICHO_PO);
    if (R.ticho) R.energie = Math.min(R.energie, 0.05);
    if (bylTicho && !R.ticho) R.faze = 1;

    // Takt: vlastní hodiny, které se nástupy jen jemně dorovnávají,
    // aby světla pulzovala pravidelně i když detekce občas mine.
    R.faze += dt * R.bpm / 60;
    if (R.nastup) {
      const chyba = R.faze < 0.5 ? -R.faze : 1 - R.faze;
      if (Math.abs(chyba) < 0.3) R.faze = Math.max(0, R.faze + chyba * 0.35);
    }
    if (R.faze >= 1) {
      R.faze -= Math.floor(R.faze);
      if (!R.ticho) {
        R.uder = true;
        R.pocetUderu++;
      }
    }
    return R;
  }

  // Ťukání tempa (klávesa T): nastaví tempo a srovná takt na poslední ťuk.
  function tap() {
    const t = performance.now() / 1000;
    if (tapy.length && t - tapy[tapy.length - 1] > 2) tapy.length = 0;
    tapy.push(t);
    if (tapy.length > 8) tapy.shift();
    R.faze = 0;
    if (tapy.length >= 2) {
      R.bpm = clamp(60 * (tapy.length - 1) / (tapy[tapy.length - 1] - tapy[0]), 50, 200);
      rucneDo = 20;
      demoFaze = 0;
    }
  }

  return {
    R, pripoj, krok, tap,
    nastavCitlivost: v => { citlivost = clamp(v); },
    nastavPrehravacStoji: v => { prehravacStoji = v; },
    priKonciZdroje: f => { priKonci = f; },
  };
})();
