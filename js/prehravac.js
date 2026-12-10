'use strict';
// YouTube přehrávač přes IFrame API. Hraje hudbu, ale zvuk z něj číst nejde (viz zvuk.js).
const Prehravac = (() => {
  let player = null, apiSlib = null;

  // Z odkazu vytáhne playlist (list=) a/nebo video (v=, youtu.be/…, /shorts/…, /embed/…).
  function rozeber(odkaz) {
    let u;
    try { u = new URL(odkaz.trim()); } catch { return null; }
    if (!/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(u.hostname)) return null;
    const list = u.searchParams.get('list');
    let v = u.searchParams.get('v');
    if (!v && u.hostname.endsWith('youtu.be')) v = u.pathname.slice(1);
    if (!v) {
      const m = u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/);
      if (m) v = m[1];
    }
    if (v && !/^[\w-]{11}$/.test(v)) v = null;
    return (list || v) ? { list, v } : null;
  }

  function nactiApi() {
    if (!apiSlib) apiSlib = new Promise((hotovo, chyba) => {
      if (window.YT && YT.Player) return hotovo();
      window.onYouTubeIframeAPIReady = hotovo;
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { apiSlib = null; chyba(new Error('Nepodařilo se načíst YouTube (jsi online?).')); };
      document.head.appendChild(s);
    });
    return apiSlib;
  }

  const CHYBY = {
    2: 'Neplatný odkaz.', 5: 'Video nejde přehrát v HTML5 přehrávači.',
    100: 'Video neexistuje nebo je soukromé.', 101: 'Autor nedovolil přehrávání mimo YouTube.',
    150: 'Autor nedovolil přehrávání mimo YouTube.', 153: 'YouTube odmítl přehrávání (stránku otevři přes http://localhost, ne jako soubor).',
  };

  async function hraj(cil, { priZmene, priChybe }) {
    await nactiApi();
    if (player) { player.destroy(); player = null; }
    const obal = document.getElementById('video');
    obal.innerHTML = '<div id="yt"></div>';
    obal.classList.remove('prazdne');
    const playerVars = { autoplay: 1, playsinline: 1, rel: 0 };
    if (cil.list) { playerVars.listType = 'playlist'; playerVars.list = cil.list; }
    player = new YT.Player('yt', {
      width: 240, height: 135,
      videoId: cil.v || undefined,
      playerVars,
      events: {
        onReady: e => e.target.playVideo(),
        onStateChange: e => priZmene(e.data, nazev()),
        // Nehratelné video v playlistu přeskočit, ať večírek nestojí.
        onError: e => {
          priChybe(CHYBY[e.data] || `Chyba přehrávače ${e.data}.`);
          if (cil.list && player) setTimeout(() => player && player.nextVideo(), 1500);
        },
      },
    });
  }

  function nazev() {
    try { return (player && player.getVideoData().title) || ''; } catch { return ''; }
  }

  function prepni() {
    if (!player || !player.getPlayerState) return;
    if (player.getPlayerState() === 1) player.pauseVideo(); else player.playVideo();
  }

  return { rozeber, hraj, prepni, nazev, dalsi: () => player && player.nextVideo() };
})();
