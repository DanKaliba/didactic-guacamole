'use strict';
// Spojení: ovládací panel, smyčka snímků, klávesy.
// ?test=3 odsimuluje 3 s v demu, vykreslí a zastaví se (pro snímky z headless Chromu).
// Další parametry (prelet, motiv, olovo, kolotoc, sneh, stoji, panel) popisuje README.
(() => {
  const $ = s => document.querySelector(s);
  const parametry = new URLSearchParams(location.search);
  const stav = $('#stav'), url = $('#url');
  const NAZVY = { demo: 'Demo', mic: 'Mikrofon', tab: 'Zvuk záložky' };
  let posledniText = '', hlaska = '', hlaskaDo = 0, titul = '', hraje = false, necinnost = 0, doStavu = 0;

  function chyba(text) {
    hlaska = '⚠ ' + text;
    hlaskaDo = 8;
    stav.classList.add('chyba');
    stav.textContent = hlaska;
    document.body.dataset.chyba = text;
  }
  addEventListener('error', e => chyba(e.message));
  addEventListener('unhandledrejection', e => chyba((e.reason && e.reason.message) || String(e.reason)));

  Scena.init($('#platno'));

  // --- ovládání ---
  const ulozenaUrl = localStorage.getItem('vanocniStrop.url');
  if (ulozenaUrl) url.value = ulozenaUrl;

  $('#formular').addEventListener('submit', async e => {
    e.preventDefault();
    const cil = Prehravac.rozeber(url.value);
    if (!cil) return chyba('Tohle nevypadá jako odkaz na YouTube.');
    localStorage.setItem('vanocniStrop.url', url.value.trim());
    url.blur();
    drzObrazovku();
    try {
      await Prehravac.hraj(cil, {
        // 1 hraje, 3 načítá (nechat běžet); pauza, konec i nespuštěno = ticho
        priZmene: (s, nazev) => {
          hraje = s === 1;
          Zvuk.nastavPrehravacStoji(s !== 1 && s !== 3);
          if (nazev) titul = nazev;
        },
        priChybe: chyba,
      });
      if (Zvuk.R.zdroj === 'demo') {
        hlaska = 'Hraje. Pro rytmus z hudby vyber Mikrofon nebo Zvuk záložky.';
        hlaskaDo = 8;
      }
    } catch (err) { chyba(err.message); }
  });

  document.querySelectorAll('[data-zdroj]').forEach(b => b.addEventListener('click', async () => {
    try {
      await Zvuk.pripoj(b.dataset.zdroj);
      drzObrazovku();
    } catch (err) {
      chyba(err.name === 'NotAllowedError' ? 'Přístup ke zvuku byl zamítnut.' : err.message);
      await Zvuk.pripoj('demo');
    }
    oznacZdroj();
  }));
  function oznacZdroj() {
    document.querySelectorAll('[data-zdroj]').forEach(b =>
      b.classList.toggle('aktivni', b.dataset.zdroj === Zvuk.R.zdroj));
  }
  Zvuk.priKonciZdroje(() => { oznacZdroj(); chyba('Sdílení zvuku skončilo, jede demo.'); });

  const zablesky = $('#zablesky'), citlivost = $('#citlivost');
  const nastavZablesky = () => { Scena.nastaveni.zablesky = zablesky.value / 100; };
  const nastavCitlivost = () => Zvuk.nastavCitlivost(citlivost.value / 100);
  zablesky.addEventListener('input', nastavZablesky);
  citlivost.addEventListener('input', nastavCitlivost);
  nastavZablesky(); nastavCitlivost();

  const celaObrazovka = () => document.fullscreenElement
    ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  $('#cela').addEventListener('click', celaObrazovka);

  // Formát: celé okno, nebo čtverec 1:1 uprostřed (pamatuje se).
  const tlFormat = $('#format');
  const nastavFormat = ctverec => {
    document.body.classList.toggle('ctverec', ctverec);
    tlFormat.textContent = 'Formát: ' + (ctverec ? '1:1' : 'celé okno');
    try { localStorage.setItem('vs-format', ctverec ? '1:1' : 'okno'); } catch (e) { /* soukromé okno */ }
    Scena.nastavFormat(ctverec);
  };
  const prepniFormat = () => nastavFormat(!Scena.nastaveni.ctverec);
  tlFormat.addEventListener('click', prepniFormat);
  let ulozenyFormat = null;
  try { ulozenyFormat = localStorage.getItem('vs-format'); } catch (e) { /* soukromé okno */ }
  nastavFormat(ulozenyFormat === '1:1' || new URLSearchParams(location.search).has('ctverec'));

  addEventListener('keydown', e => {
    if (e.target === url || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'h') document.body.classList.toggle('skryto');
    else if (k === 'f') celaObrazovka();
    else if (k === 'o') prepniFormat();
    else if (k === 't') Zvuk.tap();
    else if (k === 'n') Prehravac.dalsi();
    else if (k === ' ') { e.preventDefault(); Prehravac.prepni(); }
    else return;
    if (k !== 'h') necinnost = 0;
  });

  // Panel se po chvíli bez myši schová, pohyb myši ho vrátí.
  addEventListener('pointermove', () => { necinnost = 0; document.body.classList.remove('skryto'); });

  // Projektor nesmí usnout.
  let zamek = null;
  async function drzObrazovku() {
    if (zamek || !navigator.wakeLock) return;
    try {
      zamek = await navigator.wakeLock.request('screen');
      zamek.addEventListener('release', () => { zamek = null; });
    } catch { /* bez zámku to jede taky, jen může usnout obrazovka */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && hraje) drzObrazovku(); });

  function obnovStav(dt, R) {
    hlaskaDo -= dt;
    doStavu -= dt;
    if (doStavu > 0) return;
    doStavu = 0.25;
    if (hlaskaDo > 0) { stav.textContent = hlaska; return; }
    stav.classList.remove('chyba');
    if (document.body.classList.contains('skryto')) return;   // skrytý panel nepřekreslovat
    const sloupky = Math.round(R.energie * 8);
    const text = `${NAZVY[R.zdroj]} · ${R.ticho ? 'ticho' : Math.round(R.bpm) + ' BPM'} · ` +
      `${'▮'.repeat(sloupky)}${'▯'.repeat(8 - sloupky)}` + (titul ? ` · ♪ ${titul}` : '');
    if (text !== posledniText) stav.textContent = posledniText = text;
  }

  function krok(dt) {
    const R = Zvuk.krok(dt);
    Scena.krok(dt, R);
    Scena.kresli(R);
    obnovStav(dt, R);
    necinnost += dt;
    if (necinnost > 6 && document.activeElement !== url) document.body.classList.add('skryto');
  }

  const test = parseFloat(parametry.get('test'));
  if (test > 0) {
    // Až po usazení okna: headless Chrome mění velikost po načtení a to plátno vymaže.
    setTimeout(() => {
      Scena.ladeni({ prelet: parametry.get('prelet'), motiv: parametry.has('motiv') ? +parametry.get('motiv') : null, olovo: parametry.has('olovo'), kolotoc: parametry.has('kolotoc'), sneh: parametry.get('sneh') }, Zvuk.R);
      if (parametry.has('stoji')) Zvuk.nastavPrehravacStoji(true);   // jako pozastavený YouTube
      for (let i = 0; i < test * 60; i++) krok(1 / 60);
      document.body.classList.toggle('skryto', !parametry.has('panel'));
      const p = $('#platno');
      const stred = p.getContext('2d').getImageData(p.width >> 1, p.height >> 1, 1, 1).data;
      document.body.dataset.hotovo = `${p.width}x${p.height} ${[...stred]}`;
    }, 500);
    return;
  }

  let posledni = performance.now();
  requestAnimationFrame(function snimek(ted) {
    krok(Math.min(0.1, Math.max(0, (ted - posledni) / 1000)));
    posledni = ted;
    requestAnimationFrame(snimek);
  });
})();
