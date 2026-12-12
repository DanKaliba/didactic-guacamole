'use strict';
// Scéna: české Vánoce v 8bit, dělané na promítání na strop.
// Kreslí se do malého plátna (výška 180 px) a prohlížeč ho zvětší bez vyhlazení.
//
// Promítá se na strop, lidé se dívají ze všech stran: uprostřed motiv (jablko, perník, betlém, …),
// kolem dokola sněhový prstenec, po kterém chodí průvody nohama ven a hlavou ke středu
// (Tři králové za kometou, koledníci, běžkaři, anděl s troubou, kapři, Ježíšek…). Sníh padá od středu ven.
const Scena = (() => {
  const VYSKA = 180;

  const P = {
    bila: [244, 244, 244], sedobila: [160, 180, 215], modra: [110, 190, 240],
    cervena: [228, 52, 52], zelena: [48, 184, 80], tmzel: [22, 92, 48],
    zluta: [255, 214, 70], oranz: [255, 140, 40], ruzova: [255, 110, 180],
    fialova: [160, 96, 255], hneda: [122, 74, 36], svhneda: [190, 140, 80],
    cerna: [20, 16, 24],
    pernik: [164, 90, 40], poleva: [250, 246, 235],
    jablko: [205, 35, 45], duzina: [250, 238, 196], jadro: [225, 218, 150], seminko: [80, 44, 20],
    kapr: [180, 146, 62], kaprTm: [120, 92, 38], ploutev: [196, 104, 52],
    jmeli: [86, 164, 70], jmeliTm: [44, 104, 44], bobule: [240, 240, 228],
    zlato: [255, 196, 50], purpura: [150, 70, 190], purpuraSv: [205, 160, 230], kadidlo: [110, 40, 40],
    rizek: [214, 150, 58], rizekTm: [160, 98, 32], citron: [250, 232, 96],
    slama: [220, 190, 90], interier: [46, 28, 22], seda: [150, 150, 160], tmseda: [90, 90, 100],
    plast: [60, 100, 210], kuze: [255, 200, 160], tmkuze: [92, 56, 34], vlasy: [70, 45, 30],
    roucho: [150, 100, 60], volek: [160, 110, 70],
    skorapka: [150, 100, 50], skorapkaTm: [100, 62, 30], olovo: [190, 195, 210],
    kurka: [220, 160, 70], kurkaTm: [170, 110, 40], mandle: [245, 230, 200],
    rohlik: [240, 215, 160], linecke: [235, 196, 130], dzem: [190, 30, 50],
    ul: [205, 150, 70], ulTm: [150, 98, 40], krem: [248, 238, 205],
    cibulak: [40, 80, 180], polevka: [150, 170, 60], hrasek: [100, 130, 40], salat: [240, 225, 170],
    divok: [128, 90, 62], divokTm: [84, 56, 38], rypak: [214, 168, 150],
  };
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const u32 = c => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  const C = {}, TLUM = {}, U = {};
  for (const k in P) { C[k] = css(P[k]); TLUM[k] = css(P[k].map(v => Math.round(v * 0.3))); U[k] = u32(P[k]); }

  const BAREVNE = ['cervena', 'zluta', 'zelena', 'modra', 'ruzova', 'oranz', 'fialova'];
  // Pozadí: trojice od okraje ke středu. Mění se po 32 dobách.
  // Tmavé teplé tóny: v praxi na stropě fungují líp než světlé.
  const SCHEMATA = [
    [[8, 10, 30], [20, 24, 64], [38, 48, 110]],     // modrá noc
    [[16, 6, 28], [46, 16, 72], [86, 34, 120]],     // purpura
    [[4, 16, 14], [10, 46, 34], [22, 86, 56]],      // jmelí
  ].map(s => s.map(u32));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // --- sprity: řádky znaků, tečka = průhledná ---
  function sprite(radky, mapa) {
    const px = [];
    radky.forEach((r, y) => [...r].forEach((ch, x) => { if (mapa[ch]) px.push([x, y, mapa[ch]]); }));
    return { w: Math.max(...radky.map(r => r.length)), h: radky.length, px };
  }

  // Rozkrojené jablko napříč: jadérka tvoří hvězdičku (věští zdraví do dalšího roku).
  const JABLKO = sprite([
    '.....RRRRR.....',
    '...RRCCCCCRR...',
    '..RCCCCCCCCCR..',
    '.RCCCCCKCCCCCR.',
    '.RCCCCCKCCCCCR.',
    'RCCKCCCcCCCKCCR',
    'RCCCKKcccKKCCCR',
    'RCCCCcccccCCCCR',
    'RCCCCCcccCCCCCR',
    'RCCCCKcCcKCCCCR',
    '.RCCKKCCCKKCCR.',
    '.RCCCCCCCCCCCR.',
    '..RCCCCCCCCCR..',
    '...RRCCCCCRR...',
    '.....RRRRR.....',
  ], { R: C.jablko, C: C.duzina, c: C.jadro, K: C.seminko });

  const PERNIK = { P: C.pernik, W: C.poleva, R: C.cervena };
  const SRDCE = sprite([
    '.PPP...PPP.',
    'PWWWP.PWWWP',
    'PWPPPPPPPWP',
    'PWPPRPRPPWP',
    'PWPPPPPPPWP',
    '.PWPPPPPWP.',
    '..PWPPPWP..',
    '...PWPWP...',
    '....PWP....',
    '.....P.....',
  ], PERNIK);
  const PANACEK = sprite([
    '...PPP...',
    '..PWPWP..',
    '..PPPPP..',
    '...PWP...',
    'PPPPPPPPP',
    'PWPPWPPWP',
    '..PPPPP..',
    '..PPWPP..',
    '..PP.PP..',
    '.PPP.PPP.',
    '.WPP.PPW.',
  ], PERNIK);
  const PERNIK_HVEZDA = sprite([
    '....P....',
    '...PWP...',
    'PPPPWPPPP',
    '.PWPPPWP.',
    '..PPWPP..',
    '.PPPPPPP.',
    '.PWP.PWP.',
    'PP.....PP',
  ], PERNIK);
  // Cukroví: vanilkový rohlíček a linecké s marmeládou, obojí pocukrované.
  const ROHLICEK = sprite([
    '...RRR...',
    '.RRWRRWR.',
    'RRR...RRR',
    'RW.....WR',
    '.R.....R.',
  ], { R: C.rohlik, W: C.bila });
  const LINECKE = sprite([
    '..LLLLL..',
    '.LWLLLWL.',
    'LLLLJLLLL',
    'LLLJJJLLL',
    'LWLJJJLWL',
    'LLLLJLLLL',
    '.LLLWLLL.',
    '..LLLLL..',
  ], { L: C.linecke, J: C.dzem, W: C.bila });
  // Vosí úl: vroubkovaný kornoutek, dole bílý krém.
  const VOSI_UL = sprite([
    '..UUU..',
    '.UuuuU.',
    '.UUUUU.',
    'UuuuuuU',
    'UUUUUUU',
    'uuuuuuu',
    'FFFFFFF',
  ], { U: C.ul, u: C.ulTm, F: C.krem });
  ROHLICEK.cukr = LINECKE.cukr = true;
  const CUKROVI = [ROHLICEK, LINECKE, VOSI_UL];
  const PERNICKY = [SRDCE, PANACEK, PERNIK_HVEZDA, ...CUKROVI];

  const BETLEMSKA = sprite([
    '......Y......',
    '......Y......',
    '.....YYY.....',
    '.....YWY.....',
    'YYYYYYWYYYYYY',
    '.YYYYWWWYYYY.',
    '...YYYWYYY...',
    '....YYYYY....',
    '...YYYYYYY...',
    '...YYY.YYY...',
    '..YYY...YYY..',
    '..YY.....YY..',
    '.Y.........Y.',
  ], { Y: C.zluta, W: C.bila });

  // Betlém: chlév, oslík, Marie, Jezulátko v jeslích, Josef s holí, volek.
  const vnitrek = radky => radky.map(r => '....B' + r + 'B....');
  const BETLEM = sprite([
    '...............A...............',
    '.............AAaAA.............',
    '...........AAAAAAAAA...........',
    '.........AAaAAAAAAaAAA.........',
    '.......AAAAAAAaAAAAAAAAA.......',
    '.....AAAaAAAAAAAAAAAAAaAAA.....',
    '...AAAAAAAAAaAAAAAAAAAAAAAAA...',
    '..aaaaaaaaaaaaaaaaaaaaaaaaaaa..',
    ...vnitrek([
      'iiiiiiiiiiiiiiiiiiiii',
      'iOiOiiiiiiiiiijjihiii',
      'iOOOiiiiiiiiiikkihiii',
      'iOKOOiiiiiiiiijjihviv',
      'iOOooMMiiiiiiJJJJhVVV',
      'iOOiMMkiiiiiiJJJkhVKV',
      'iOOiMMMMiHHHiJJJJhvvv',
      'iOOMMMMkikWWiJJJJhiii',
      'iOOMMMMMDDDDDJJJJhiii',
      'iiiMMMMMiDiDiJJJJhiii',
      'iiiMMMMMDiiiDiJiJhiii',
      'SSSSSSSSSSSSSSSSSSSSS',
    ]),
    '..aaaaaaaaaaaaaaaaaaaaaaaaaaa..',
  ], {
    A: C.slama, a: C.hneda, B: C.svhneda, i: C.interier, O: C.seda, o: C.tmseda, K: C.cerna,
    M: C.plast, k: C.kuze, W: C.bila, j: C.vlasy, J: C.roucho, h: C.svhneda, V: C.volek, v: C.poleva,
    H: C.zluta, D: C.hneda, S: C.slama,
  });

  const VANOCKA = sprite([
    '....HHHHHHHHHHHHH....',
    '..HHaHHhHHaHHhHHaH...',
    '.HhHHhHHhHHhHHhHHhHH.',
    'HHHHhHHHhHHHhHHHhHHHH',
    'HhHHHhHHHhHHHhHHHhHHH',
    '.HHhHHhHHhHHhHHhHHhH.',
    '..HHHHHHHHHHHHHHHHH..',
  ], { H: C.kurka, h: C.kurkaTm, a: C.mandle });

  // Lodička ze skořápky se svíčkou (plamínek se kreslí zvlášť, ať bliká).
  const LODICKA = sprite([
    '....S....',
    '....S....',
    'OoOOOOoOO',
    '.OOoOOOO.',
    '..OOOOO..',
  ], { S: C.bila, O: C.skorapka, o: C.skorapkaTm });

  const STREVIC_RADKY = [
    '........KK..',
    '.......KKK..',
    'KKKKKKKKKK..',
    'KKKKKKKKKKK.',
    'KKKKKKKKKKKK',
    'SSSSSSSSSSSS',
  ];
  const STREVIC_MAPA = { K: C.cervena, S: C.cerna };
  const STREVIC = [sprite(STREVIC_RADKY, STREVIC_MAPA), sprite([...STREVIC_RADKY].reverse(), STREVIC_MAPA)];


  // Dívka hází střevícem přes rameno (dopadne-li špičkou ke dveřím, do roka se vdá).
  // Poloha 0: ruka nahoře po hodu; 1: ruka dole. Na jedné noze zůstala jen punčocha.
  const DIVKA = [0, 1].map(f => sprite([
    '...RRRR....',
    '..RRRRRR...',
    '.RRjjjjRR..',
    '.RjkkkkjR..',
    f ? '.RkBkkBkR..' : '.RkBkkBkR.k',
    f ? '.jpkkkkpj..' : '.jpkkkkpjk.',
    f ? '.jjkkmkjj..' : '.jjkkmkjk..',
    f ? 'jjWWWWWWjj.' : 'jjWWWWWWk..',
    'jjWKKKKWjj.',
    f ? 'jkWKKKKWkj.' : 'jkWKKKKWj..',
    '.k.KKKK.j..',
    '..DDDDDD...',
    '.DDDDDDDD..',
    'DDDDDDDDDD.',
    '..k...k....',
    '..N...b....',
  ], { R: C.vlasy, j: C.slama, k: C.kuze, B: C.modra, p: C.ruzova, m: C.cervena, W: C.bila, K: C.tmseda,
    D: C.hneda, N: C.cerna, b: C.bila }));

  // Běžkař klasickou technikou: vzpřímený, dlouhé úzké lyže se špičkou, hůlky dozadu.
  // Poloha 0: krok (nohy od sebe, hůlka vpředu); 1: odpich (nohy u sebe, hůlky za tělem).
  const BEZKAR_MAPA = { C: C.zelena, c: C.bila, k: C.kuze, J: C.cervena, j: C.bila, N: C.tmseda, B: C.cerna, H: C.seda, L: C.hneda };
  const BEZKAR = [[
    '......c.........',
    '.....CCC........',
    '.....CCCC.......',
    '......kk........',
    '......kk........',
    '.....JJJJ.......',
    '....JjjjJJ......',
    '...kJJJJJJk.....',
    '..H..JJJJ..k....',
    '.H...NNNN...H...',
    'H...NN..NN...H..',
    '...NN....NN..H..',
    '..BB......BB...L',
    'LLLLLLLLLLLLLLLL',
  ], [
    '......c.........',
    '.....CCC........',
    '.....CCCC.......',
    '......kk........',
    '......kk........',
    '.....JJJJ.......',
    '....JjjjJJ......',
    '....JJJJJJ......',
    '...kJJJJJk......',
    '..H..NNN.H......',
    '.H...NNN.H......',
    'H....NNN..H.....',
    '.....BBB.......L',
    'LLLLLLLLLLLLLLLL',
  ]].map(r => sprite(r, BEZKAR_MAPA));

  // Anděl s troubou ohlašuje narození Ježíška; křídla mávají do rytmu.
  const ANDEL_MAPA = { Z: C.zlato, j: C.slama, k: C.kuze, T: C.zluta, W: C.bila, R: C.modra };
  const ANDEL = [[
    '....ZZZZZ.........',
    '.....jjj..........',
    'W...jkkk.......TT.',
    'WW..jkkkTTTTTTTTT.',
    'WWW..kk.kk.....TT.',
    'WWWW.RRRR.........',
    '.WWWWRRRRR........',
    '..WWWRRRRR........',
    '....RRRRRR........',
    '....RRRRRRR.......',
    '...RRRRRRRR.......',
    '..RRRRRRRRR.......',
    '.RRRRRRRRR........',
  ], [
    '....ZZZZZ.........',
    '.....jjj..........',
    '....jkkk.......TT.',
    '....jkkkTTTTTTTTT.',
    '.....kk.kk.....TT.',
    '..WW.RRRR.........',
    'WWWWWRRRRR........',
    'WWWWWRRRRR........',
    '.WW.RRRRRR........',
    '....RRRRRRR.......',
    '...RRRRRRRR.......',
    '..RRRRRRRRR.......',
    '.RRRRRRRRR........',
  ]].map(r => sprite(r, ANDEL_MAPA));

  // Koledníci jako z lidového betléma: první nese hvězdu a zpívá ze zpěvníku, za ním muzikanti.
  // Nástroj přepíše řádky postavy; poloha 1 je pohyb na dobu (palička dolů, smyčec tam a zpět).
  const NASTROJE = {
    zpevnik: [{ 6: '.JJJJJKK..', 7: 'JJJJJJKK..' }, {}],
    trubka: [{ 3: '..kkk....T', 4: '..kkkTTTTT', 5: '.SSSSSk..T' }, {}],
    buben: [{ 5: '.SSSSS..h.', 6: '.JJJJJk.h.', 7: 'JJJJJJWWW.', 8: '.JJJJJDDD.', 9: '.JJJJJWWW.' },
      { 6: '.JJJJJkh..', 7: 'JJJJJJWhW.', 8: '.JJJJJDDD.', 9: '.JJJJJWWW.' }],
    housle: [{ 3: '..kkk...l.', 4: '..kkk..l..', 5: '.SSSSHlk..', 6: '.JJJJHH...' },
      { 3: '..kkk.....', 4: '..kkkl....', 5: '.SSSSHHlk.', 6: '.JJJJHH...' }],
    klarinet: [{ 4: '..kkkQ....', 5: '.SSSSSQ...', 6: '.JJJJJkQ..', 7: 'JJJJJJ.Q..', 8: '.JJJJJ..Q.' }, {}],
  };
  const kolednik = (cepice, kabat, nastroj) => [0, 1].map(f => {
    const radky = [
      '...B......',
      '..CCC.....',
      '.CCCCC....',
      '..kkk.....',
      '..kkk.....',
      '.SSSSS....',
      '.JJJJJ....',
      'JJJJJJ....',
      '.JJJJJ....',
      '.JJJJJ....',
      f ? '..NN......' : '..N.N.....',
      f ? '..NN......' : '.NN.NN....',
    ];
    const [klid, pohyb] = NASTROJE[nastroj];
    for (const [r, s] of Object.entries({ ...klid, ...(f ? pohyb : {}) })) radky[r] = s;
    return sprite(radky, { B: C.bila, C: C[cepice], k: C.kuze, S: C.zluta, J: C[kabat], K: C.bila, N: C.tmseda,
      T: C.zluta, W: C.bila, D: C.cervena, h: C.svhneda, H: C.hneda, l: C.seda, Q: C.cerna });
  });
  // Daník a Ája (sprity ze hry na svatební stránce, vzhled se nemění): staví sněhuláka.
  // Koukají doprava; polohy nohou: stoji, krok1, krok2, skok.
  const BARVY_OSOB = { k: '#1B1B1B', s: '#F4C9A3', w: '#FFFFFF', o: '#E8862A', O: '#B65D14', p: '#F4A6C0', r: '#D7262E',
    R: '#8E1218', b: '#3B2614', B: '#2A1A0E', c: '#2F6FD6', C: '#1D4796', v: '#D23B2E', j: '#4A4F57', n: '#C9962A' };
  const POLOHY = ['stoji', 'krok1', 'krok2', 'skok'];
  const DANIK = (() => {
    const horni = ['..bbbbbb..', '.bbbbbbbb.', '.bssssssb.', '.bkkskksb.', '.BssssssB.', '.BBswwsBB.', '..BBBBBB..', '...BBBB...',
      '..vccccv..', '.vccccccv.', '.vcccCccv.', '.vccccccv.', '.sccccccs.'];
    const nohy = {
      stoji: ['..jjjjjj..', '..jj..jj..', '..jj..jj..', '..jj..jj..', '..nnn.nnn.'],
      krok1: ['..jjjjjj..', '.jj....jj.', '.jj....jj.', '.jj....jj.', 'nnn....nnn'],
      krok2: ['...jjjj...', '...jjjj...', '...jjjj...', '...jjjj...', '...nnnnn..'],
      skok: ['..jjjjjj..', '.jj....jj.', 'nn.....jj.', '.......nn.', '..........'],
    };
    return POLOHY.map(f => sprite(horni.concat(nohy[f]), BARVY_OSOB));
  })();
  const AJA = (() => {
    const hlava = ['....oo....', '...oOOo...', '....oo....', '..oooooo..', '.oooooooo.', '.osssssso.', '.ssskssks.', '.ssssssss.',
      '..sssRss..', '....pp....', '..rrrrrr..'];
    const telo = ['.krrrrrrk.', '.rrrrrrrr.', 'rrrrrrrrrr'];
    const dole = {
      stoji: telo.concat(['...k..k...', '..kk.kk...']),
      krok1: telo.concat(['..k....k..', '.kk....kk.']),
      krok2: telo.concat(['....kk....', '...kkk....']),
      skok: ['krrrrrrrrk', 'rrrrrrrrrr', 'RrrrrrrrrR', '..k....k..', '.k......k.'],
    };
    return POLOHY.map(f => sprite(hlava.concat(dole[f]), BARVY_OSOB));
  })();
  const OSOBY = [DANIK, AJA];
  const KOLEDNICI = [
    kolednik('cervena', 'zelena', 'zpevnik'), kolednik('modra', 'cervena', 'trubka'),
    kolednik('zelena', 'fialova', 'buben'), kolednik('oranz', 'modra', 'housle'), kolednik('fialova', 'zelena', 'klarinet'),
  ];

  // Divočáci (koukají doprava, dvě polohy nohou): kanec s klem, bachyně a pruhovaná selata.
  const divok = (samec, f) => {
    // dvě dvojice nohou (2 px široké, kopýtka tmavě), v druhé poloze zkřížené
    const nohy = z => [...'..............'].map((_, x) => (f ? [4, 5, 8, 9] : [2, 3, 10, 11]).includes(x) ? z : '.').join('');
    return sprite([
      '..D.D.D.D.....',
      '.DDDDDDDDDD...',
      'DBBBBBBBBBBDD.',
      'DBBBBBBBBBBBBB',
      'DBBBBBBBBBBEBn',
      '.BBBBBBBBBBBnn',
      samec ? '..DBBBBBBBBWnn' : '..DBBBBBBBBBnn',
      nohy('B'), nohy('D'),
    ], { B: C.divok, D: C.divokTm, E: C.cerna, n: C.rypak, W: C.bila });
  };
  const sele = f => {
    const nohy = z => [...'..........'].map((_, x) => (f ? [1, 3, 6, 8] : [2, 4, 5, 7]).includes(x) ? z : '.').join('');
    return sprite([
      '..BBBBBBB.',
      '.BsssssBBB',
      'BBBBBBBBEn',
      'BsssssBBBn',
      '.BBBBBBBBn',
      nohy('B'), nohy('D'),
    ], { B: C.skorapka, s: C.rohlik, E: C.cerna, n: C.rypak, D: C.divokTm });
  };
  const DIVOCI = [divok.bind(null, true), divok.bind(null, false), sele, sele, sele, sele].map(fn => [fn(0), fn(1)]);

  // Písmo 3×5 na stuhu za andělem.
  const PISMO = {
    N: '101111111101101', A: '010101111101101', R: '110101110101101', O: '010101101101010',
    D: '110101101101110', I: '111010010010111', L: '100100100100111', S: '011100010001110',
    E: '111100110100111', '!': '010010010000010', ' ': '000000000000000',
  };
  const VZKAZ = 'NARODIL SE!';

  // Hrachová polévka s osmaženými kostičkami v cibulákové míse.
  const POLEVKA = sprite([
    '...WWWWWWWWWWWWWWW...',
    '.WWPPPPPPPPPPPPPPPWW.',
    'WWPPkPPpPPPkPPpPPPPWW',
    'WWPPPPkPPpPPPPkPPPPWW',
    '.WWPPPPPPPPPPPPPPPWW.',
    'BWWWBWWWBWWWBWWWBWWWB',
    '.WBWWWBWWWBWWWBWWWBW.',
    '..WWBWWWBWWWBWWWBWW..',
    '...WWWWWWWWWWWWWWW...',
    '.....BBBBBBBBBBB.....',
  ], { W: C.bila, B: C.cibulak, P: C.polevka, p: C.hrasek, k: C.kurka });

  // Řízek s citronem a bramborový salát (mrkev, okurka) na cibulákovém talíři.
  const TALIR = sprite([
    '.....BBBBBBBBBBBBBBB.....',
    '...BBWWWWWWWWWWWWWWWBB...',
    '..BWWRRRRRRWWWSSSSSWWWB..',
    '.BWRRrRRRCCRWSSoSSgSSWWB.',
    'BWRRRRrRCCCRWSgSSSoSSSSWB',
    'BWWRRRRRRRRWWSSSSgSSoSSWB',
    '.BWWRRrRRRWWWWSSSSSSSWWB.',
    '..BBWWWWWWWWWWWWWWWWWBB..',
    '....BBBBBBBBBBBBBBBBB....',
  ], { W: C.bila, B: C.cibulak, R: C.rizek, r: C.rizekTm, C: C.citron, S: C.salat, o: C.oranz, g: C.zelena });

  // Vánoční stromek: čtyři patra, na větvích svítí barevná světýlka (L), která se na dobu přepínají.
  const STROMEK = (() => {
    const stred = 9;
    const radek = (pol, znak) => '.'.repeat(stred - pol) + znak.repeat(2 * pol + 1) + '.'.repeat(stred - pol);
    const radky = [radek(0, 'Y'), radek(1, 'Y'), radek(2, 'Y'), radek(1, 'Y'), radek(0, 'Y')];
    [[1, 4], [2, 5], [3, 6], [4, 6]].forEach(([od, n], patro) => {
      for (let r = 0; r < n; r++) {
        const pol = od + r;
        const kraj = r === n - 1 ? 'g' : 'G';
        let ra = radek(pol, 'G');
        ra = [...ra].map((ch, x) => {
          if (ch === '.') return ch;
          const d = Math.abs(x - stred);
          if (d === pol) return 'g';
          if (r === n - 1) return d % 2 ? 'g' : 'G';
          return r > 0 && d < pol - 1 && (x + 2 * r + patro) % 7 === 0 ? 'L' : kraj;
        }).join('');
        radky.push(ra);
      }
    });
    for (let r = 0; r < 3; r++) radky.push(radek(1, 'T'));
    const s = sprite(radky, { G: C.jmeli, g: C.jmeliTm, L: C.jmeliTm, T: C.hneda, Y: C.zlato });
    s.svetla = [];
    radky.forEach((ra, y) => [...ra].forEach((ch, x) => { if (ch === 'L') s.svetla.push([x, y]); }));
    return s;
  })();

  // Uprostřed se střídá po 32 dobách spolu s barvou oblohy.
  // pulz: motiv se na dobu zvětší; hvezda: nad motivem svítí betlémská hvězda s paprsky.
  const STRED = [
    { s: JABLKO, m: 2, pulz: true },
    { s: SRDCE, m: 3, pulz: true },
    { s: BETLEM, m: 2, pulz: false, hvezda: true },
    { s: VANOCKA, m: 3, pulz: true },
    { s: POLEVKA, m: 3, pulz: true, para: true },
    { s: TALIR, m: 3, pulz: true },
    { s: STROMEK, m: 3, pulz: true },
  ];

  // Tři králové (dary nesou vpředu); dvě polohy nohou.
  const kral = (roucho, kuze) => [0, 1].map(f => sprite([
    '.Z.Z.Z.',
    '.ZZZZZ.',
    '..kkk..',
    '..kkk..',
    '..RRR..',
    '.RRRRR.',
    'RRRRRZZ',
    '.RRRRZZ',
    '.RRRRR.',
    '.RRRRR.',
    f ? '..RR...' : '.R..R..',
  ], { Z: C.zlato, k: C[kuze], R: C[roucho] }));
  const KRALOVE = [kral('cervena', 'kuze'), kral('zelena', 'kuze'), kral('fialova', 'tmkuze')];   // poslední jde Baltazar

  // Kapr plave doprava; dvě polohy ocasu.
  const KAPR_TELO = [
    '..........DDDD......',
    '........DDDDDD......',
    'T.....GGGGGGGGGG....',
    'TT..GGGgGGgGGgGGGG..',
    'TTTGGGgGGgGGgGGGGKGG',
    'TTTGGGGGGGGGGGGGGGGM',
    'TT..GGGgGGgGGgGGGG..',
    'T.....GGGGGGGGGG....',
    '.........FF..FF.....',
  ];
  const OCAS_B = ['...', '.T.', 'TTT', 'TTT', '.T.', '...'];
  const KAPR_MAPA = { D: C.kaprTm, G: C.kapr, g: C.kaprTm, T: C.ploutev, F: C.ploutev, K: C.cerna, M: C.kaprTm };
  const KAPR = [
    sprite(KAPR_TELO, KAPR_MAPA),
    sprite(KAPR_TELO.map((r, y) => (y >= 2 && y <= 7) ? OCAS_B[y - 2] + r.slice(3) : r), KAPR_MAPA),
  ];

  const ZVONEK = sprite([
    '....R....',
    '...ZZZ...',
    '..ZzZZZ..',
    '..ZzZZZ..',
    '..ZzZZZ..',
    '.ZZzZZZZ.',
    '.ZZZZZZZ.',
    'ZZZZZZZZZ',
  ], { Z: C.zlato, z: C.zluta, R: C.cervena });

  const JMELI = sprite([
    '.......B.......',
    '.......B.......',
    '....RRRBRRR....',
    '.....RRRRR.....',
    '....R..B..R....',
    '..LL...B...LL..',
    '.LLLL..B..LLLL.',
    'LLLLl.BBB.lLLLL',
    'LLl..LWBWL..lLL',
    '.L...LWWWL...L.',
    '.....LLlLL.....',
    '......L.L......',
  ], { L: C.jmeli, l: C.jmeliTm, B: C.hneda, R: C.cervena, W: C.bobule });

  const RIZEK = sprite([
    '...RRRRRRR....',
    '.RRrRRRRrRRR..',
    'RRRRRRrRRRRRR.',
    'RrRRRRRRRRrRRR',
    'RRRRrRRRRRRRCC',
    '.RRRRRRRrRRCCC',
    '..RRRRRRRRRCC.',
    '....RRRRRR....',
  ], { R: C.rizek, r: C.rizekTm, C: C.citron });

  const notaSprite = barva => sprite([
    '..NN.',
    '..N.N',
    '..N.N',
    '..N..',
    '.NN..',
    'NNN..',
    '.N...',
  ], { N: C[barva] });
  const NOTY = ['bila', 'zluta', 'purpuraSv'].map(notaSprite);

  const KADIDLO = sprite([
    '..K..',
    '.KKK.',
    'HHHHH',
    '.HHH.',
  ], { K: C.kadidlo, H: C.hneda });

  let cv, ctx, W, H, obr, buf, lvl, vzd, bay, retPlatno, zarovky, kadidla, jmeli, zavejPlatno;
  let t = 0, snimek = 0, schema = 0, stredI = 0, posledniR = null;
  const S = {
    olovo: null, kolotoc: null, sypani: [],
    zablesk: 0, barvaZablesku: 'cervena', puls: 0,
    hvezdy: [], vlocky: [], castice: [], noty: [], kour: [], pernicky: [], prelet: null,
  };
  const nastaveni = { zablesky: 0.6, ctverec: false };
  const nahoda = (a, b) => a + Math.random() * (b - a);
  const vyber = pole => pole[Math.floor(Math.random() * pole.length)];
  // Částice: max se odvodí ze zivot; strop počtu, ať rychlá hudba nezahltí snímek.
  const castice = c => { if (S.castice.length < 600) { c.max = c.zivot; S.castice.push(c); } };
  // Smaže mrtvé prvky na místě (bez nového pole každý snímek).
  const promaz = (pole, ziva) => { let j = 0; for (const x of pole) if (ziva(x)) pole[j++] = x; pole.length = j; };
  // Poskok na dobu: střídavě sudé a liché prvky.
  const poskok = (i, R) => (i + R.pocetUderu) % 2 === 0 ? Math.round(S.puls * 3) : 0;

  function init(platno) {
    cv = platno;
    ctx = cv.getContext('2d');
    prizpusob();
    addEventListener('resize', prizpusob);
  }

  // Šířka podle poměru stran okna, takže pixely zůstanou čtvercové na jakémkoli projektoru.
  // Formát 1:1 kreslí čtverec (CSS ho vycentruje).
  function prizpusob() {
    const pomer = nastaveni.ctverec ? 1 : innerWidth / Math.max(1, innerHeight);
    H = VYSKA;
    W = Math.max(160, Math.round(H * pomer / 2) * 2);
    if (cv.width === W && cv.height === H && lvl) return;
    cv.width = W; cv.height = H;
    ctx.imageSmoothingEnabled = false;   // zvětšené sprity bez rozmazání (změna velikosti ho resetuje)
    obr = ctx.createImageData(W, H);
    buf = new Uint32Array(obr.data.buffer);
    lvl = new Float32Array(W * H); vzd = new Float32Array(W * H); bay = new Float32Array(W * H);
    const cx = W / 2, cy = H / 2, r = Math.hypot(cx, cy);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = Math.hypot(x - cx, y - cy) / r;
      vzd[i] = d;
      lvl[i] = Math.pow(1 - d, 1.6) * 2;
      bay[i] = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    }
    rozmisti();
    if (posledniR) kresli(posledniR);   // změna velikosti plátno vymaže
  }

  function rozmisti() {
    S.hvezdy = Array.from({ length: Math.round(W * H / 700) }, () => ({
      x: Math.floor(nahoda(8, W - 8)), y: Math.floor(nahoda(8, H - 8)),
      ph: nahoda(0, 6.3), rych: nahoda(0.8, 3), barva: vyber(['bila', 'bila', 'zluta', 'modra']), blesk: 0,
    }));
    S.vlocky = Array.from({ length: Math.round(W * H / 320) }, () => ({
      x: nahoda(0, W), y: nahoda(0, H), v: nahoda(6, 18), ph: nahoda(0, 6.3),
      drift: nahoda(2, 8), typ: Math.random() < 0.12 ? 2 : (Math.random() < 0.5 ? 1 : 0),
    }));
    if (!S.pernicky.length) S.pernicky = Array.from({ length: Math.max(5, Math.round(W / 40)) }, (_, j) => {
      const p = { s: PERNICKY[j % PERNICKY.length], vx: nahoda(-4, 4), vy: nahoda(-3, 3), ph: nahoda(0, 6.3) };
      do { p.x = nahoda(16, W - 28); p.y = nahoda(16, H - 28); } while (veStredu(p));
      return p;
    });
    kadidla = [{ x: 16, y: H - 22 }, { x: W - 21, y: H - 22 }];
    // Jmelí visí od všech čtyř okrajů směrem ke středu (u = otočení, místní "dolů" míří dovnitř).
    jmeli = [
      { x: Math.round(W * 0.3), y: 0, u: 0, delka: 10 }, { x: Math.round(W * 0.7), y: H, u: Math.PI, delka: 10 },
      { x: 0, y: Math.round(H * 0.5), u: -Math.PI / 2, delka: 8 }, { x: W, y: Math.round(H * 0.5), u: Math.PI / 2, delka: 8 },
    ];
    postavZavej();
    postavRet();
  }

  // ---- dráha dokola: promítá se na strop, lidé se dívají ze všech stran ----
  // Elipsa podél okrajů; postavy na ní stojí nohama ven a hlavou ke středu.
  const poloosy = k => [(W / 2 - 16) * k, (H / 2 - 12) * k];
  function naDraze(th, k) {
    const [a, b] = poloosy(k);
    return { x: W / 2 + Math.cos(th) * a, y: H / 2 + Math.sin(th) * b,
      u: Math.atan2(a * Math.sin(th), b * Math.cos(th)) - Math.PI / 2 };
  }
  // Kreslí v místních souřadnicích: počátek na dráze, +y míří ven (k "zemi"), −x po směru θ.
  function naDrazeKresli(o, fn) {
    ctx.save(); ctx.translate(Math.round(o.x), Math.round(o.y)); ctx.rotate(o.u); fn(); ctx.restore();
  }
  // Místní bod / rychlost → obrazovka.
  const vektor = (o, lx, ly) => ({ vx: lx * Math.cos(o.u) - ly * Math.sin(o.u), vy: lx * Math.sin(o.u) + ly * Math.cos(o.u) });
  const doSveta = (o, lx, ly) => { const v = vektor(o, lx, ly); return { x: o.x + v.vx, y: o.y + v.vy }; };

  // Sněhový prstenec: zem, po které chodí průvody (vnitřní okraj = přesně dráha).
  function postavZavej() {
    const [a, b] = poloosy(1);
    zavejPlatno = document.createElement('canvas');
    zavejPlatno.width = W; zavejPlatno.height = H;
    const zc = zavejPlatno.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - W / 2) / a, dy = (y - H / 2) / b, e = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      const tl = 0.07 + 0.025 * Math.sin(th * 5) + 0.015 * Math.sin(th * 11 + 1);
      if (e < 1 || e > 1 + tl) continue;
      const okraj = e > 1 + tl - 0.02;
      zc.fillStyle = okraj || bay[y * W + x] > 0.88 ? C.sedobila : C.bila;
      zc.fillRect(x, y, 1, 1);
    }
  }

  // Sypání cukroví: hrst rohlíčků a lineckých spadne přes strop, na dobu se převrací.
  // Velké vločky padají spolu s cukrovím (o něco pomaleji); na dobu se střídají dva tvary.
  const VLOCKY = [[
    '...W...',
    '.W.W.W.',
    '..WWW..',
    'WWWsWWW',
    '..WWW..',
    '.W.W.W.',
    '...W...',
  ], [
    'W.....W',
    '.W.W.W.',
    '..WWW..',
    '.WWsWW.',
    '..WWW..',
    '.W.W.W.',
    'W.....W',
  ]].map(r => sprite(r, { W: C.bila, s: C.modra }));

  function nasypCukrovi() {
    for (let i = 0; i < 10; i++) {
      S.sypani.push({ s: vyber(CUKROVI), x: nahoda(10, W - 20), y: nahoda(-60, -10), vy: nahoda(18, 32), ph: i });
    }
    for (let i = 0; i < 12; i++) {
      S.sypani.push({ vlocka: true, x: nahoda(6, W - 12), y: nahoda(-70, -8), vy: nahoda(12, 22), ph: i });
    }
  }

  function pohniSypani(dt) {
    for (const c of S.sypani) { c.y += c.vy * dt; c.x += Math.sin(t * 2 + c.ph) * 6 * dt; }
    promaz(S.sypani, c => c.y < H + 10);
  }

  function kresliSypani(R) {
    for (const c of S.sypani) {
      if (c.vlocka) kresliSprite(VLOCKY[(R.pocetUderu + c.ph) % 2], c.x, c.y);
      else kresliSprite(c.s, c.x, c.y, 1, (R.pocetUderu + c.ph) % 2 === 0);
    }
  }

  // Kolotoč: perníčky se na 16 dob seřadí do kruhu kolem středu a točí se s rytmem.
  function spustKolotoc() {
    S.kolotoc = { uhel: 0, dob: 16 };
  }

  // Girlanda kolem okraje: lano prověšené mezi háčky po ~40 px, žárovka každých 8 px.
  function postavRet() {
    const lano = [];
    const o = 4, pruvis = 5;
    const strany = [
      [o, o, W - 1 - o, o, 0, 1], [W - 1 - o, o, W - 1 - o, H - 1 - o, -1, 0],
      [W - 1 - o, H - 1 - o, o, H - 1 - o, 0, -1], [o, H - 1 - o, o, o, 1, 0],
    ];
    for (const [x0, y0, x1, y1, nx, ny] of strany) {
      const delka = Math.hypot(x1 - x0, y1 - y0);
      const useku = Math.max(1, Math.round(delka / 40));
      const kroku = Math.ceil(delka);
      for (let k = 0; k < kroku; k++) {
        const s = k / kroku, p = Math.sin(Math.PI * ((s * useku) % 1)) * pruvis;
        lano.push([Math.round(x0 + (x1 - x0) * s + nx * p), Math.round(y0 + (y1 - y0) * s + ny * p), nx, ny]);
      }
    }
    retPlatno = document.createElement('canvas');
    retPlatno.width = W; retPlatno.height = H;
    const rc = retPlatno.getContext('2d');
    rc.fillStyle = C.tmzel;
    for (const [x, y] of lano) rc.fillRect(x, y, 1, 1);
    zarovky = [];
    for (let k = 4; k < lano.length; k += 8) {
      const [x, y, nx, ny] = lano[k];
      zarovky.push({ x: x + nx * 2, y: y + ny * 2 });
    }
  }

  // ---------------- pohyb ----------------

  function krok(dt, R) {
    t += dt;
    if (R.uder) naUder(R);
    else if (R.nastup) {
      // Nástup mimo dobu (synkopa): menší záblesk.
      S.zablesk = Math.max(S.zablesk, 0.4 * nastaveni.zablesky * R.sila * R.energie);
      if (R.sila > 0.7 && R.energie > 0.4) prskavka();
    }
    if (R.nastup && S.noty.length < 14 && Math.random() < 0.5) vypustNotu();
    S.zablesk *= Math.exp(-dt * R.bpm / 20);
    S.puls *= Math.exp(-dt * 8);

    for (const h of S.hvezdy) h.blesk = Math.max(0, h.blesk - dt * 3);
    pohniSnih(dt, R);
    pohniPernicky(dt, R);
    pohniKour(dt, R);
    pohniNoty(dt);
    pohniCastice(dt);
    pohniPrelet(dt, R);
    pohniOlovo(dt);
    pohniSypani(dt);
    pohniSnehulaka(dt, R);
    if (STRED[stredI].para) {
      // pára z polévky: stoupá pořád, na dobu se vyvalí víc
      const davka = (Math.random() < dt * 6 ? 1 : 0) + (R.uder ? 5 : 0);
      for (let i = 0; i < davka; i++) {
        castice({ x: W / 2 + nahoda(-24, 24), y: H / 2 - 14, vx: nahoda(-3, 3), vy: nahoda(-16, -8), g: -2,
          zivot: 1.6, barva: vyber(['bila', 'sedobila']) });
      }
    }
  }

  // Lití olova: kapka spadne a ztuhne v náhodný tvar, který chvíli zůstane a pak zmizí.
  function liOlovo() {
    const x = Math.round(nahoda(W * 0.2, W * 0.8));
    const y = Math.round(nahoda(H * 0.25, H * 0.75));
    if (Math.abs(x - W / 2) < 50 && Math.abs(y - H / 2) < 50) return;   // ne přes střed
    const tvar = new Set(['0,0']);
    let px = 0, py = 0;
    for (let i = 0; i < 70; i++) {
      [px, py] = vyber([...tvar]).split(',').map(Number);
      px += Math.round(nahoda(-1, 1)); py += Math.round(nahoda(-1, 1));
      if (Math.abs(px) < 9 && Math.abs(py) < 7) tvar.add(px + ',' + py);
    }
    S.olovo = { x, y, kapkaY: -4, cas: 0, tvar: [...tvar].map(s => s.split(',').map(Number)) };
  }

  function pohniOlovo(dt) {
    const o = S.olovo;
    if (!o) return;
    if (o.kapkaY < o.y) {
      o.kapkaY += dt * 160;
      if (o.kapkaY >= o.y) {
        for (let k = 0; k < 14; k++) {
          const a = nahoda(0, Math.PI * 2), v = nahoda(15, 35);
          castice({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, zivot: 0.4, barva: 'bila', jiskra: true });
        }
      }
    } else {
      o.cas += dt;
      if (o.cas > 6) S.olovo = null;
    }
  }

  function kresliOlovo() {
    const o = S.olovo;
    if (!o) return;
    if (o.kapkaY < o.y) {
      ctx.fillStyle = C.olovo;
      ctx.fillRect(o.x - 1, Math.round(o.kapkaY), 2, 3);
      return;
    }
    for (const [dx, dy] of o.tvar) {
      const x = o.x + dx, y = o.y + dy;
      if (o.cas > 4.5 && ((x + y + snimek) & 1)) continue;
      ctx.fillStyle = dy < 0 && (dx + dy) % 3 === 0 ? C.bila : (dy > 2 ? C.sedobila : C.olovo);
      ctx.fillRect(x, y, 1, 1);
    }
  }

  function naUder(R) {
    S.puls = 1;
    const prvni = R.pocetUderu % 4 === 0;
    if (prvni) S.barvaZablesku = BAREVNE[(R.pocetUderu / 4) % BAREVNE.length];
    if (R.pocetUderu % 32 === 0) {
      schema = (schema + 1) % SCHEMATA.length;
      stredI = (stredI + 1) % STRED.length;
    }
    if (!S.olovo && R.pocetUderu % 32 === 16 && Math.random() < 0.6) liOlovo();
    if (S.prelet) preletNaDobu(R);
    // pocukrované cukroví na dobu opráší cukr
    for (const p of S.pernicky) if (p.s.cukr) {
      for (let i = 0; i < 2; i++) castice({ x: p.x + nahoda(1, p.s.w - 1), y: p.y + p.s.h, vx: nahoda(-3, 3), vy: nahoda(4, 10),
        g: 10, zivot: 0.8, barva: 'bila' });
    }
    if (R.pocetUderu % 64 === 48 && R.energie > 0.3) nasypCukrovi();
    if (S.kolotoc && --S.kolotoc.dob <= 0) {
      // konec kolotoče: perníčky se rozletí ven
      for (const p of S.pernicky) {
        const a = Math.atan2(p.y - H / 2, p.x - W / 2);
        p.vx = Math.cos(a) * 5; p.vy = Math.sin(a) * 4;
      }
      S.kolotoc = null;
    } else if (!S.kolotoc && R.pocetUderu % 64 === 32 && R.energie > 0.4) spustKolotoc();
    S.zablesk = Math.max(S.zablesk, nastaveni.zablesky * (0.25 + 0.75 * R.energie) * (prvni ? 1 : 0.55));
    for (let i = 0; i < 2 + Math.round(R.energie * 4); i++) vyber(S.hvezdy).blesk = 1;
    if (prvni && R.energie > 0.5) prskavka();
    if (!S.prelet && R.pocetUderu % 16 === 0 && Math.random() < 0.7) vypustPrelet(R);
  }

  // Sníh padá od středu ven: pro každého diváka pod stropem "dolů" k němu.
  function pohniSnih(dt, R) {
    const rych = (0.4 + R.bpm / 150) * (0.5 + R.energie) * (1 + S.puls * 0.8);
    const [a, b] = poloosy(1);
    for (const v of S.vlocky) {
      const dx = v.x - W / 2, dy = v.y - H / 2, d = Math.hypot(dx, dy) || 1;
      const kyv = Math.sin(t * 0.8 + v.ph) * v.drift;
      v.x += (dx / d * v.v * rych - dy / d * kyv) * dt;
      v.y += (dy / d * v.v * rych + dx / d * kyv) * dt;
      // na sněhovém prstenci vločka "dopadne" a znovu se objeví blíž středu
      if (Math.hypot((v.x - W / 2) / a, (v.y - H / 2) / b) > 1.02) {
        ({ x: v.x, y: v.y } = naDraze(nahoda(0, Math.PI * 2), nahoda(0.15, 0.6)));
      }
    }
  }

  // Perníčky se odráží od okrajů a od středu, aby nezakryly jablko nebo betlém.
  const veStredu = p => Math.abs(p.x + p.s.w / 2 - W / 2) < 46 && Math.abs(p.y + p.s.h / 2 - H / 2) < 48;
  function pohniPernicky(dt, R) {
    const k = S.kolotoc;
    if (k) {
      if (!R.ticho) k.uhel += dt * R.bpm / 60 * Math.PI * 2 / 16;   // otočka za 16 dob
      const n = S.pernicky.length;
      S.pernicky.forEach((p, i) => {
        const a = k.uhel + i * Math.PI * 2 / n;
        const tx = W / 2 + Math.cos(a) * 72 - p.s.w / 2, ty = H / 2 + Math.sin(a) * 56 - p.s.h / 2;
        const f = Math.min(1, dt * 3);
        p.x += (tx - p.x) * f; p.y += (ty - p.y) * f;
      });
      return;
    }
    for (const p of S.pernicky) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      // Směr podle strany, ne obrácením: po zmenšení okna by se perníček venku jen třásl.
      if (p.x < 10) p.vx = Math.abs(p.vx); else if (p.x > W - 10 - p.s.w) p.vx = -Math.abs(p.vx);
      if (p.y < 10) p.vy = Math.abs(p.vy); else if (p.y > H - 10 - p.s.h) p.vy = -Math.abs(p.vy);
      if (veStredu(p)) {
        p.vx = Math.sign(p.x + p.s.w / 2 - W / 2 || 1) * Math.abs(p.vx || 3);
        p.vy = Math.sign(p.y + p.s.h / 2 - H / 2 || 1) * Math.abs(p.vy || 3);
      }
    }
  }

  // Purpura: kouř z kadidel, hustší s hlasitostí.
  function pohniKour(dt, R) {
    for (const k of kadidla) {
      if (Math.random() < dt * (4 + R.energie * 10)) {
        S.kour.push({ x: k.x + 2, y: k.y - 1, vx: nahoda(-2, 2), vy: nahoda(-9, -5), ph: nahoda(0, 6.3), zivot: 0, max: nahoda(4, 7) });
      }
    }
    for (const k of S.kour) {
      k.zivot += dt;
      k.y += k.vy * dt;
      k.x += (k.vx + Math.sin(t * 1.3 + k.ph) * 4) * dt;
    }
    promaz(S.kour, k => k.zivot < k.max);
  }

  // Noty z Rybovky vyletují ze sněhového prstence ke středu na nástupy.
  function vypustNotu(x, y) {
    if (x === undefined) ({ x, y } = naDraze(nahoda(0, Math.PI * 2), 1));
    const d = Math.hypot(W / 2 - x, H / 2 - y) || 1, v = nahoda(12, 22);
    S.noty.push({ s: vyber(NOTY), x: x - 2, y: y - 3, vx: (W / 2 - x) / d * v, vy: (H / 2 - y) / d * v,
      ph: nahoda(0, 6.3), zivot: 0, max: nahoda(2, 3.2) });
  }

  function pohniNoty(dt) {
    for (const n of S.noty) { n.zivot += dt; n.y += n.vy * dt; n.x += (n.vx + Math.sin(t * 3 + n.ph) * 10) * dt; }
    promaz(S.noty, n => n.zivot < n.max);
  }

  function pohniCastice(dt) {
    for (const c of S.castice) {
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.vy += c.g * dt;
      c.vx *= 1 - dt * 1.5; c.vy *= 1 - dt * 0.5;
      c.zivot -= dt;
    }
    promaz(S.castice, c => c.zivot > 0);
  }

  // Prskavka: krátké jiskry do všech stran.
  function prskavka() {
    const x = nahoda(W * 0.15, W * 0.85), y = nahoda(H * 0.15, H * 0.85);
    const n = Math.round(nahoda(18, 30));
    for (let k = 0; k < n; k++) {
      const a = nahoda(0, Math.PI * 2), v = nahoda(30, 70), z = nahoda(0.3, 0.7);
      castice({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 30, zivot: z,
        barva: vyber(['bila', 'zluta', 'zluta', 'oranz']), jiskra: true });
    }
  }

  // Průvody a přelety obcházejí strop dokola po elipse (k = poloměr dráhy, 1 = po sněhu).
  // Za dob přeletu udělají celé kolo. Postup (usel) i rozestup členů se měří v px po oblouku,
  // takže na krátkých bocích elipsy jdou stejně daleko od sebe jako nahoře.
  // rozptyl: každý člen o kus jinou dráhou; konec: kratší přelet než celé kolo (px).
  const DRAHY = {
    kapri: { dob: 24, k: 0.78, mezera: 26, rozptyl: 0.1 }, jezisek: { dob: 16, k: 0.72, clenu: 1 },
    kralove: { dob: 32, k: 1, mezera: 24, clenu: 3 }, rizky: { dob: 16, k: 0.82, mezera: 18, rozptyl: 0.1 },
    lodicky: { dob: 40, k: 1, mezera: 22, clenu: 4 }, strevic: { dob: 8, k: 1, clenu: 1, konec: 245 },
    bezkar: { dob: 20, k: 1, mezera: 40, clenu: 2 }, andel: { dob: 24, k: 0.92, clenu: 1 },
    kolednici: { dob: 36, k: 1, mezera: 20, clenu: 5 }, divoci: { dob: 36, k: 1, mezera: 30, clenu: 6, rozptyl: 0.04 },
  };
  const OBLOUK_KROKU = 360;
  function vypustPrelet(R, typ = vyber(['kapri', 'kapri', 'jezisek', 'jezisek', 'kralove', 'kralove', 'kolednici', 'kolednici',
    'andel', 'andel', 'bezkar', 'bezkar', 'divoci', 'divoci', 'lodicky', 'strevic', 'rizky'])) {
    const d = DRAHY[typ];
    const clenu = d.clenu || 1 + Math.floor(Math.random() * 3);
    const smer = Math.random() < 0.5 ? 1 : -1, th0 = nahoda(0, Math.PI * 2);
    // tabulka délky oblouku od startu ve směru chůze (jednou na přelet)
    const [a, b] = poloosy(d.k), krok = Math.PI * 2 / OBLOUK_KROKU, oblouk = new Float32Array(OBLOUK_KROKU + 1);
    for (let j = 1; j <= OBLOUK_KROKU; j++) {
      const th = th0 + smer * (j - 0.5) * krok;
      oblouk[j] = oblouk[j - 1] + Math.hypot(a * Math.sin(th), b * Math.cos(th)) * krok;
    }
    const obvod = oblouk[OBLOUK_KROKU], mezera = d.mezera || 0;
    const konec = d.konec || obvod + (clenu - 1) * mezera;
    S.prelet = {
      typ, smer, k: d.k, th0, oblouk, obvod, mezera, usel: 0, konec,
      rych: (d.konec || obvod) / (d.dob * 60 / R.bpm),
      clenove: Array.from({ length: clenu }, (_, i) => ({ i, ph: nahoda(0, 6.3), dk: d.rozptyl ? nahoda(-d.rozptyl, d.rozptyl) : 0 })),
    };
  }

  // Úhel na dráze po ušlé vzdálenosti (px) od startu.
  function uhelPoOblouku(p, s) {
    const o = p.oblouk;
    let lo = 0, hi = OBLOUK_KROKU;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (o[m] <= s) lo = m; else hi = m; }
    const f = (s - o[lo]) / ((o[hi] - o[lo]) || 1);
    return p.th0 + p.smer * (lo + f) * Math.PI * 2 / OBLOUK_KROKU;
  }

  // Člen jde právě jedno celé kolo: objeví se na startu a zmizí, když ho obejde.
  const usloClenem = (p, c) => p.usel - c.i * p.mezera;
  const naCeste = (p, c) => { const s = usloClenem(p, c); return s >= 0 && s <= p.obvod; };
  const LET_STREVICE = 180;   // px, které střevíc přeletí, než dopadne
  // Poloha člena na dráze (střevíc letí obloukem ke středu, dopadne na sníh a chvíli tam leží).
  function polohaClena(p, c) {
    let k = p.k + c.dk, s = usloClenem(p, c);
    if (p.typ === 'strevic') {
      s = Math.min(s, LET_STREVICE);
      k -= 0.45 * Math.sin(s / LET_STREVICE * Math.PI);
    }
    return naDraze(uhelPoOblouku(p, s), k);
  }

  function pohniPrelet(dt, R) {
    const p = S.prelet;
    if (!p) return;
    p.usel += p.rych * dt;
    if (p.usel > p.konec) { S.prelet = null; return; }
    const vpred = -p.smer;                                       // místní směr chůze
    p.clenove.forEach((c, i) => {
      if (!naCeste(p, c)) return;
      const o = polohaClena(p, c);
      const cast = (lx, ly, vlx, vly, zivot, barva, extra) => {
        castice({ ...doSveta(o, lx, ly), ...vektor(o, vlx, vly), g: 0, zivot, barva, ...extra });
      };
      if (p.typ === 'jezisek') {
        if (Math.random() < dt * 60) cast(-vpred * 6 + nahoda(-2, 2), -10 + nahoda(-2, 2), nahoda(-6, 6), nahoda(2, 10), 1, vyber(['zlato', 'zluta', 'bila']));
      } else if (p.typ === 'kapri') {
        if (Math.random() < dt * 2) cast(vpred * 10, -8, nahoda(-2, 2), nahoda(-10, -6), 1.5, 'modra', { bublina: true });
      } else if (p.typ === 'kralove' && i === 0) {
        if (Math.random() < dt * 25) cast(vpred * 14, -40 + nahoda(-1, 1), -vpred * nahoda(8, 20), nahoda(-2, 3), 1, vyber(['zluta', 'bila', 'oranz']));
      } else if (p.typ === 'rizky') {
        if (Math.random() < dt * 3) cast(-vpred * 6, -2, nahoda(-4, 4), nahoda(4, 10), 0.8, 'rizekTm');
      } else if (p.typ === 'bezkar') {
        if (Math.random() < dt * 14) cast(-vpred * 12, -1, -vpred * nahoda(6, 14), nahoda(-8, -2), 0.7, vyber(['bila', 'sedobila']));
      } else if (p.typ === 'divoci') {
        if (Math.random() < dt * 5) cast(-vpred * 12, -1, -vpred * nahoda(2, 8), nahoda(-8, -3), 0.6, 'sedobila');
      } else if (p.typ === 'andel') {
        if (Math.random() < dt * 20) cast(vpred * 16, -19, vpred * nahoda(6, 16), nahoda(-4, 4), 0.8, vyber(['zluta', 'zlato']));
      }
    });
  }

  // Na dobu: anděl troubí a koledníci zpívají (noty letí ke středu).
  function preletNaDobu(R) {
    const p = S.prelet;
    if (p.typ !== 'andel' && p.typ !== 'kolednici') return;
    const c = vyber(p.clenove), o = polohaClena(p, c);
    const kde = p.typ === 'andel' ? doSveta(o, -p.smer * 16, -19) : doSveta(o, 0, -26);
    if (S.noty.length < 20) vypustNotu(kde.x, kde.y);
  }
  // ---- Sněhulák: Daník s Ájou skutálejí koule, postaví ho a pak všichni tři tančí. ----
  // Postup se počítá v dobách a v tichu stojí. Kolo trvá 64 dob, pak se staví jinde.
  // Staví se nahoře nebo dole na prstenci, kde je dráha skoro rovná (koule leží na zemi).
  // Daník valí velkou kouli zleva, Ája zprava nejdřív prostřední (do 8. doby) a pak hlavu (9.–16.).
  // a–z: kdy koule roste; Ája mezitím přeběhne k hlavě.
  const KOULE = [{ r: 9, od: -70, k: 0, a: 0, z: 16 }, { r: 6, od: 70, k: 24, a: 0, z: 8 }, { r: 5, od: 70, k: 34, a: 9, z: 16 }];
  const STOJI_OSOBY = [-30, 30];
  const DOB_SNEHULAKA = 64;
  const mezi = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const hladce = x => x * x * (3 - 2 * x);

  function pohniSnehulaka(dt, R) {
    const s = S.sneh;
    if (!s || s.b >= DOB_SNEHULAKA) {
      S.sneh = { th: vyber([Math.PI / 2, -Math.PI / 2]) + nahoda(-0.4, 0.4), b: 0 };
      return;
    }
    if (!R.ticho) s.b += dt * R.bpm / 60;
  }

  function kresliKouli(x, y, r) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      ctx.fillStyle = dx + dy > r * 0.7 ? C.sedobila : C.bila;
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }

  function kresliSnehulaka(R) {
    const s = S.sneh;
    if (!s) return;
    const b = s.b, f = Math.floor(b) % 2, tanec = b >= 24 && b < 40;
    naDrazeKresli(naDraze(s.th, 1), () => {
      // koule: kutálejí se (0–16 dob) a rostou, pak se zvedají na sebe (16–22)
      const [k0, k1, k2] = KOULE.map(k => {
        const u = hladce(mezi(b, k.a, k.z));
        return { r: Math.round(2 + (k.r - 2) * u), x: Math.round(k.od + (k.k - k.od) * u) };
      });
      const skok = tanec ? Math.round(S.puls * 3) : 0;
      k0.y = -k0.r - skok;
      const zvedni = (k, t, cilY) => {
        const e = hladce(t);
        k.x = Math.round(k.x * (1 - e));
        k.y = Math.round(-k.r + (cilY + k.r) * e - Math.sin(e * Math.PI) * 8);
      };
      k1.y = -k1.r; k2.y = -k2.r;
      zvedni(k1, mezi(b, 16, 19), -2 * k0.r - k1.r + 2 - skok);
      zvedni(k2, mezi(b, 19, 22), -2 * k0.r - 2 * k1.r - k2.r + 4 - skok);
      [k0, k1, k2].forEach((k, i) => { if (b > KOULE[i].a) kresliKouli(k.x, k.y, k.r); });

      // ozdoby: oči, mrkev, šála, cylindr a ruce z větviček (ve tanci mávají)
      if (b >= 22) {
        const hx = k2.x, hy = k2.y, my = k1.y;
        ctx.fillStyle = C.cerna;
        ctx.fillRect(hx - 2, hy - 1, 1, 1); ctx.fillRect(hx + 1, hy - 1, 1, 1);
        ctx.fillRect(hx - 3, hy - k2.r - 1, 7, 1); ctx.fillRect(hx - 2, hy - k2.r - 5, 5, 4);
        ctx.fillStyle = C.oranz; ctx.fillRect(hx, hy, 3, 1);
        ctx.fillStyle = C.cervena; ctx.fillRect(hx - 3, hy + k2.r - 1, 7, 2);
        ctx.fillStyle = C.hneda;
        const nahoru = tanec && f ? -1 : 0;
        for (let i = 1; i <= 5; i++) {
          ctx.fillRect(k1.x - k1.r - i, my + i * nahoru, 1, 1);
          ctx.fillRect(k1.x + k1.r + i - 1, my - i * (tanec && !f ? 1 : 0), 1, 1);
        }
      }

      // Daník s Ájou: valí koule, při stavbě stojí kolem, pak tančí dokola, nakonec odejdou
      if (b >= 46) return;
      const krok = f ? 'krok1' : 'krok2';
      OSOBY.forEach((osoba, i) => {
        // místo za koulí, kterou právě valí (Daník vlevo, Ája vpravo)
        const zaKouli = i === 0 ? k0.x - k0.r - 8 : (b < 9 ? k1.x + k1.r + 8 : k2.x + k2.r + 8);
        let x, zrc = i === 1, poloha = krok;
        if (b < 8 || i === 0 && b < 16) {
          x = zaKouli;
        } else if (b < 9) {
          // Ája běží od prostřední koule k hlavě
          x = (k1.x + k1.r + 8) + (k2.x + k2.r + 8 - k1.x - k1.r - 8) * hladce(b - 8); zrc = false;
        } else if (b < 16) {
          x = zaKouli;
        } else if (b < 24) {
          x = zaKouli + (STOJI_OSOBY[i] - zaKouli) * hladce(mezi(b, 16, 18)); zrc = x > 0;
          if (b >= 18) poloha = 'stoji';
        } else if (b < 40) {
          const beat = (Math.floor(b) + i) % 2;
          x = Math.round(Math.sin(b * Math.PI / 8 + i * Math.PI) * 34);
          zrc = beat === 1; poloha = beat ? 'stoji' : 'skok';
        } else {
          x = STOJI_OSOBY[i] * (1 + (b - 40) * 0.6); zrc = x < 0;
        }
        const spr = osoba[POLOHY.indexOf(poloha)];
        kresliSprite(spr, Math.round(x) - 10, -spr.h * 2 - (tanec ? poskok(i, R) : 0), 2, zrc);
      });
    });
  }

  // Kometa: zářivá hlava a ohon proti směru letu, který řídne a mění barvu.
  function kresliKometu(hx, hy, smer) {
    const delka = 46 + Math.round(S.puls * 8);
    for (let k = 1; k < delka; k++) {
      const f = k / delka, x = hx - smer * k, rozptyl = Math.round(f * 3);
      const barva = f < 0.2 ? C.bila : f < 0.5 ? C.zluta : C.oranz;   // barva pásu jednou na sloupec
      for (let d = -rozptyl; d <= rozptyl; d++) {
        const y = hy + d + Math.round(k * 0.12);           // ohon mírně klesá dozadu
        if ((f > 0.35 && ((x + y + snimek) & 1)) || (f > 0.7 && ((x * 3 + y) % 4))) continue;
        ctx.fillStyle = barva;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    const r = 2 + (S.puls > 0.5 ? 1 : 0);
    ctx.fillStyle = C.zluta;
    ctx.fillRect(hx - r - 1, hy, 2 * r + 3, 1); ctx.fillRect(hx, hy - r - 1, 1, 2 * r + 3);
    ctx.fillStyle = C.bila;
    ctx.fillRect(hx - 1, hy - 1, 3, 3);
  }


  // ---------------- kreslení ----------------

  // Sprite se při prvním použití předkreslí do malého plátna (zvlášť zrcadlený),
  // pak je každé kreslení jediný drawImage místo stovek fillRect.
  function predkresli(s, zrcadlo) {
    const p = document.createElement('canvas');
    p.width = s.w; p.height = s.h;
    const c = p.getContext('2d');
    for (const [px, py, barva] of s.px) {
      c.fillStyle = barva;
      c.fillRect(zrcadlo ? s.w - 1 - px : px, py, 1, 1);
    }
    return p;
  }

  function kresliSprite(s, x, y, m = 1, zrcadlo = false) {
    const klic = zrcadlo ? 'platnoZ' : 'platno';
    const p = s[klic] || (s[klic] = predkresli(s, zrcadlo));
    ctx.drawImage(p, Math.round(x), Math.round(y), s.w * m, s.h * m);
  }

  function kresliPozadi(R) {
    const pal = SCHEMATA[schema], fc = U[S.barvaZablesku], z = S.zablesk;
    const jas = 0.1 + R.energie * 0.6;
    for (let i = 0, n = buf.length; i < n; i++) {
      const b = bay[i];
      if (z * (1 - vzd[i] * 0.6) > b) { buf[i] = fc; continue; }
      let l = lvl[i] + jas;
      if (l > 2) l = 2;
      const k = l | 0;
      buf[i] = (l - k > b) ? pal[k < 2 ? k + 1 : 2] : pal[k];
    }
    ctx.putImageData(obr, 0, 0);
  }

  function kresliHvezdy() {
    for (const h of S.hvezdy) {
      const tw = 0.5 + 0.5 * Math.sin(t * h.rych + h.ph);
      if (h.blesk > 0.2) {
        ctx.fillStyle = C.bila;
        const r = h.blesk > 0.6 ? 2 : 1;
        ctx.fillRect(h.x - r, h.y, 2 * r + 1, 1);
        ctx.fillRect(h.x, h.y - r, 1, 2 * r + 1);
      } else if (tw > 0.35) {
        ctx.fillStyle = tw > 0.8 ? C[h.barva] : TLUM[h.barva];
        ctx.fillRect(h.x, h.y, 1, 1);
      }
    }
  }

  function kresliKour() {
    for (const k of kadidla) kresliSprite(KADIDLO, k.x, k.y);
    for (const k of S.kour) {
      const f = k.zivot / k.max, x = Math.round(k.x), y = Math.round(k.y);
      if (f > 0.6 && ((x + y + snimek) & 1)) continue;
      ctx.fillStyle = f < 0.35 ? C.purpura : C.purpuraSv;
      ctx.fillRect(x, y, f < 0.5 ? 1 : 2, 1);
    }
  }

  // Střed: vlna světla na každou dobu, motiv se pulzem zvětší.
  function kresliStred(R) {
    const cx = W >> 1, cy = H >> 1;
    const motiv = STRED[stredI];
    if (S.puls > 0.08) {
      const r = 16 + (1 - S.puls) * 55;
      ctx.fillStyle = C[S.barvaZablesku];
      const kroku = Math.round(r * 6);
      for (let k = 0; k < kroku; k++) {
        if (k & 1 && S.puls < 0.5) continue;
        const a = k / kroku * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
      }
    }
    const m = motiv.m + (motiv.pulz && S.puls > 0.6 ? 1 : 0);
    const horni = cy - (motiv.s.h * m >> 1);
    if (motiv.hvezda) {
      const hy = horni - 10;
      kresliPaprsky(cx, hy, R);
      kresliSprite(BETLEMSKA, cx - (BETLEMSKA.w >> 1), hy - (BETLEMSKA.h >> 1));
    }
    const x0 = cx - (motiv.s.w * m >> 1);
    kresliSprite(motiv.s, x0, horni, m);
    if (motiv.s.svetla) motiv.s.svetla.forEach(([x, y], j) => {
      ctx.fillStyle = C[BAREVNE[(j + R.pocetUderu) % BAREVNE.length]];
      ctx.fillRect(x0 + x * m, horni + y * m, m, m);
      if (S.puls > 0.4) { ctx.fillStyle = C.bila; ctx.fillRect(x0 + x * m, horni + y * m, 1, 1); }
    });
  }

  // Paprsky hvězdy: délka podle pulzu a hlasitosti, na každou dobu pootočení o 22,5°.
  // V tichu pulz ani hlasitost nejsou, takže zůstanou krátké a nehybné.
  function kresliPaprsky(cx, cy, R) {
    const delka = 5 + S.puls * 30 * nastaveni.zablesky + R.energie * 14;
    const pootoceni = (R.pocetUderu % 2) * Math.PI / 8;
    for (let k = 0; k < 8; k++) {
      const a = pootoceni + k * Math.PI / 4, dl = delka * (k % 2 ? 0.6 : 1);
      for (let r = 7; r < dl + 7; r++) {
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
        const f = (r - 7) / dl;
        if (f > 0.5 && ((x + y) & 1)) continue;
        ctx.fillStyle = f < 0.4 ? C.zluta : C.oranz;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Perníčky střídavě poskočí na dobu.
  function kresliPernicky(R) {
    S.pernicky.forEach((p, j) => {
      const skok = poskok(j, R);
      kresliSprite(p.s, p.x, p.y - skok, 1, Math.sin(t * 0.5 + p.ph) < 0);
    });
  }

  function kresliSnih() {
    for (const v of S.vlocky) {
      const x = Math.round(v.x), y = Math.round(v.y);
      if (v.typ === 2) {
        ctx.fillStyle = C.sedobila;
        ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
        ctx.fillStyle = C.bila; ctx.fillRect(x, y, 1, 1);
      } else {
        ctx.fillStyle = v.typ ? C.bila : C.sedobila;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function kresliNoty() {
    for (const n of S.noty) {
      if (n.zivot > n.max - 0.6 && (snimek & 1)) continue;
      kresliSprite(n.s, n.x, n.y);
    }
  }

  function kresliCastice() {
    for (const c of S.castice) {
      const x = Math.round(c.x), y = Math.round(c.y);
      if (c.zivot / c.max < 0.3 && ((x + y + snimek) & 1)) continue;
      ctx.fillStyle = C[c.barva];
      if (c.jiskra) {
        // jiskra jako krátká čárka ve směru letu
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(Math.round(c.x - c.vx * 0.03), Math.round(c.y - c.vy * 0.03), 1, 1);
      } else if (c.bublina) {
        ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1);
        ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
      } else {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Každý člen se kreslí v místních souřadnicích: nohy v počátku, hlava ke středu stropu.
  function kresliPrelet(R) {
    const p = S.prelet;
    if (!p) return;
    const zrc = p.smer > 0, f = R.pocetUderu % 2, vpred = -p.smer;
    p.clenove.forEach((c, i) => naCeste(p, c) && naDrazeKresli(polohaClena(p, c), () => {
      if (p.typ === 'kapri') {
        const vlnka = Math.round(Math.sin(t * 2 + c.ph) * 2);
        kresliSprite(KAPR[(f + (c.ph > 3 ? 1 : 0)) % 2], -10, -12 + vlnka, 1, zrc);
      } else if (p.typ === 'kralove') {
        // kometa vede: hlava vpředu nad cestou, ohon se táhne dozadu nad krále
        if (i === 0) kresliKometu(vpred * 14, -40, vpred);
        kresliSprite(KRALOVE[i][(f + i) % 2], -7, -22, 2, zrc);
      } else if (p.typ === 'kolednici') {
        if (i === 0) {
          // první nese hvězdu na tyči, na dobu se zatočí
          ctx.fillStyle = C.hneda; ctx.fillRect(vpred * 8, -38, 1, 20);
          kresliSprite(BETLEMSKA, vpred * 8 - (BETLEMSKA.w >> 1), -38 - (BETLEMSKA.h >> 1) - Math.round(S.puls * 2));
        }
        kresliSprite(KOLEDNICI[i][R.ticho ? 0 : f], -10, -24, 2, zrc);
      } else if (p.typ === 'bezkar') {
        kresliSprite(BEZKAR[(f + i) % 2], -16, -28, 2, zrc);
      } else if (p.typ === 'divoci') {
        // velcí vepředu, selata za nimi poskakují na dobu
        const sele = i > 1;
        kresliSprite(DIVOCI[i][(f + i) % 2], sele ? -10 : -14, sele ? -14 - poskok(i, R) : -18, 2, zrc);
      } else if (p.typ === 'andel') {
        kresliStuhu(-vpred * 22, -30, vpred);
        kresliSprite(ANDEL[f], -18, -26 - Math.round(Math.sin(t * 2) * 2), 2, zrc);
      } else if (p.typ === 'lodicky') {
        const y = -5 + Math.round(Math.sin(t * 1.5 + c.ph) * 1.5);
        kresliSprite(LODICKA, -4, y);
        // plamínek: na dobu vyšlehne
        const vys = 1 + ((i + R.pocetUderu) % 2 === 0 && S.puls > 0.4 ? 1 : 0);
        ctx.fillStyle = C.zluta; ctx.fillRect(0, y - 1 - vys, 1, vys);
        ctx.fillStyle = C.oranz; ctx.fillRect((snimek >> 3) % 2, y - 2 - vys, 1, 1);
      } else if (p.typ === 'strevic') {
        // v letu se na dobu převrací, po dopadu leží podrážkou na sněhu
        const poloha = p.usel < LET_STREVICE ? R.pocetUderu % 4 : 0;
        kresliSprite(STREVIC[poloha >> 1], -6, -6, 1, (poloha & 1) === 1);
      } else if (p.typ === 'rizky') {
        kresliSprite(RIZEK, -7, -12 - poskok(i, R), 1, zrc);
      } else {
        // Ježíšek: zlaté světýlko a pod ním zvoneček, který cinká na dobu.
        const y = -14 + Math.round(Math.sin(p.usel * 0.06) * 4), r = 3 + Math.round(S.puls * 2);
        ctx.fillStyle = C.zlato;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const d = dx * dx + dy * dy;
          if (d <= r * r && (d <= 4 || ((dx + dy + snimek) & 1))) ctx.fillRect(dx, y + dy, 1, 1);
        }
        ctx.fillStyle = C.bila; ctx.fillRect(-1, y - 1, 3, 3);
        kresliSprite(ZVONEK, -4, y + 6);
        const srdce = Math.round(Math.sin(R.faze * Math.PI * 2) * 2 * Math.max(0.3, S.puls));
        ctx.fillStyle = C.hneda; ctx.fillRect(srdce, y + 14, 1, 2);
      }
    }));
    // dívka stojí tam, odkud střevíc hodila; ruku má nahoře hned po hodu
    if (p.typ === 'strevic') naDrazeKresli(naDraze(p.th0, 1), () =>
      kresliSprite(DIVKA[p.usel < 40 ? 0 : 1], -11, -32, 2, zrc));
  }

  // Stuha za andělem s nápisem NARODIL SE!, vlní se; písmo se nezrcadlí.
  function kresliStuhu(x0, y0, vpred) {
    const sirka = VZKAZ.length * 4 + 3;
    const zacatek = vpred > 0 ? x0 - sirka : x0;
    for (let x = 0; x < sirka; x++) {
      const vlna = Math.round(Math.sin(x * 0.25 - t * 4) * 2);
      ctx.fillStyle = C.zluta; ctx.fillRect(zacatek + x, y0 + vlna, 1, 7);
      ctx.fillStyle = C.zlato; ctx.fillRect(zacatek + x, y0 + vlna + 7, 1, 1);
      const zn = PISMO[VZKAZ[(x - 2) >> 2]], sl = (x - 2) & 3;
      if (x < 2 || !zn || sl === 3) continue;
      ctx.fillStyle = C.cervena;
      for (let r = 0; r < 5; r++) if (zn[r * 3 + sl] === '1') ctx.fillRect(zacatek + x, y0 + vlna + 1 + r, 1, 1);
    }
  }

  // Jmelí visí od všech okrajů ke středu a pohupuje se.
  function kresliJmeli() {
    jmeli.forEach((j, i) => {
      const kyv = Math.round(Math.sin(t * 1.5 + i) * 1 + S.puls * (i % 2 ? -1 : 1));
      naDrazeKresli(j, () => {
        ctx.fillStyle = C.hneda;
        for (let y = 0; y < j.delka; y++) ctx.fillRect(y > j.delka / 2 ? kyv : 0, y, 1, 1);
        kresliSprite(JMELI, -7 + kyv, j.delka);
      });
    });
  }
  function kresliRet(R) {
    ctx.drawImage(retPlatno, 0, 0);
    const vzor = Math.floor(R.pocetUderu / 16) % 3, u = R.pocetUderu;
    const beh = Math.floor((u + R.faze) * 6);
    zarovky.forEach((z, j) => {
      let barva, sviti;
      if (vzor === 0) { barva = BAREVNE[(j + u) % BAREVNE.length]; sviti = true; }
      else if (vzor === 1) { barva = BAREVNE[j % BAREVNE.length]; sviti = (j + u) % 2 === 0; }
      else { barva = BAREVNE[Math.floor(j / 4) % BAREVNE.length]; sviti = (((j - beh) % 12) + 12) % 12 < 4; }
      if (sviti) {
        if (S.puls > 0.3 || R.energie > 0.6) {
          ctx.fillStyle = TLUM[barva];
          ctx.fillRect(z.x - 2, z.y, 1, 2); ctx.fillRect(z.x + 3, z.y, 1, 2);
          ctx.fillRect(z.x, z.y - 2, 2, 1); ctx.fillRect(z.x, z.y + 3, 2, 1);
        }
        ctx.fillStyle = C[barva];
        ctx.fillRect(z.x, z.y, 2, 2);
        ctx.fillStyle = C.bila;
        ctx.fillRect(z.x, z.y, 1, 1);
      } else {
        ctx.fillStyle = TLUM[barva];
        ctx.fillRect(z.x, z.y, 2, 2);
      }
    });
  }

  function kresli(R) {
    posledniR = R;
    snimek++;
    kresliPozadi(R);
    kresliHvezdy();
    ctx.drawImage(zavejPlatno, 0, 0);
    kresliSnehulaka(R);
    kresliKour();
    kresliStred(R);
    kresliPernicky(R);
    kresliSnih();
    kresliNoty();
    kresliSypani(R);
    kresliOlovo();
    kresliPrelet(R);
    kresliCastice();
    kresliJmeli();
    kresliRet(R);
  }

  // Ladění z URL (?test=…): přelet doprostřed, motiv uprostřed, olovo, kolotoč; seznam v README.
  function ladeni({ prelet, motiv, olovo, kolotoc, sneh }, R) {
    if (sneh !== null && sneh !== undefined) S.sneh = { th: Math.PI / 2, b: Number(sneh) };
    if (kolotoc) spustKolotoc();
    if (prelet === 'cukrovi') { nasypCukrovi(); S.sypani.forEach(c => { c.y += 60; }); return; }
    if (motiv !== null && STRED[motiv]) { stredI = motiv; schema = motiv % SCHEMATA.length; }
    if (olovo) while (!S.olovo) liOlovo();
    if (prelet && DRAHY[prelet]) {
      vypustPrelet(R, prelet);
      S.prelet.usel = prelet === 'strevic' ? 0 : S.prelet.obvod * 0.2;   // rovnou kus cesty, ať je průvod vidět
    }
  }

  function nastavFormat(ctverec) { nastaveni.ctverec = ctverec; if (cv) prizpusob(); }

  return { init, krok, kresli, nastaveni, nastavFormat, ladeni };
})();
