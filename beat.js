// Discoteca, played in the page from 2:20 by YouTube's official player (Keinemusik's own upload). The rugs jump on its kicks.
// YouTube may show an ad first: it is left to play, then the song starts. If nothing has started after WAIT seconds, Apple's official 30-second clip of the song plays instead.
// YouTube's rules: the player stays visible while it plays, at least 200 x 200 px. FIRST = the second of any kick.
const Beat = (() => {
  const VIDEO = "VxEmLVhFeV8", START = 140, BPM = 120, FIRST = .105, CLIP_FIRST = .135, WAIT = 5;
  const clip = new Audio(); clip.preload = "none"; clip.loop = true;
  clip.src = "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/27/13/32/27133298-86b4-f427-dcb0-4ce1f7a62cbf/mzaf_4234445619030128543.plus.aac.p.m4a";
  let player, ready, src = null, waiting = false, buffered = false, timer, change = () => {}, seen = 0, at = 0;      // src: null = silent, "ad", "tube" or "clip" = what is playing
  const set = s => { waiting = false; change(src = s); };
  const load = () => ready ??= new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = no; document.head.append(s);
    window.onYouTubeIframeAPIReady = () => player = new YT.Player("tube", {
      width: 200, height: 200, videoId: VIDEO, playerVars: { start: START, playsinline: 1, rel: 0 },
      events: {
        onReady: ok, onError: no,
        onStateChange: e => {
          if (e.data === 0) { player.seekTo(START); player.playVideo(); }
          if (e.data === 3 && waiting) buffered = true;
          if (e.data === -1 && waiting && buffered) { clearTimeout(timer); clip.pause(); set("ad"); }       // unstarted again after loading = an ad is on
          if (e.data === 1) { if (src === "clip" || (!src && !waiting)) player.stopVideo(); else { clearTimeout(timer); clip.pause(); set("tube"); } }
          if (e.data === 2 && src === "tube") set(null);
        },
      },
    });
  });
  return {
    onchange(f) { change = f; },
    pulse() {                                                   // 1 on the kick, falls to 0
      if (!src || src === "ad") return 0;
      const t = src === "clip" ? clip.currentTime : player.getCurrentTime(), now = performance.now() / 1000;
      if (t !== seen) { const d = t - (at + now); at = Math.abs(d) > .12 ? t - now : at + d * .1; seen = t; }   // the time comes in steps: smooth it
      const b = (at + now - (src === "clip" ? CLIP_FIRST : FIRST)) * BPM / 60;
      return (1 - (b - Math.floor(b))) ** 1.6;
    },
    /** fails only when neither can play */
    toggle: () => new Promise((ok, no) => {
      clearTimeout(timer);
      if (src === "clip") { clip.pause(); set(null); return ok(); }
      if (src === "tube") { player.pauseVideo(); return ok(); }
      if (src === "ad") { player.stopVideo(); set(null); return ok(); }
      waiting = true; buffered = false;
      clip.muted = true; clip.play().catch(() => {});           // started silently inside the press: phones only allow sound that a press began
      const spare = () => {
        clearTimeout(timer); if (src) return;
        player?.stopVideo?.(); clip.currentTime = 0; clip.muted = false; clip.play().then(() => { set("clip"); ok(); }, no);
      };
      timer = setTimeout(spare, WAIT * 1000);
      load().then(() => { if (waiting) player.playVideo(); }, spare);
    }),
  };
})();
