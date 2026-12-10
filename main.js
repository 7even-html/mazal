const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NIGHT = Date.parse("2027-01-01T00:00:00+01:00"), LOOM = Date.parse("2026-12-01T00:00:00+01:00");   // loom set up 1 December, last row at midnight

// how much of the big rug is woven today: the word is always readable, the top only closes at midnight on the 31st
const today = () => .58 + .42 * Math.min(1, Math.max(0, (Date.now() - LOOM) / (NIGHT - LOOM)));

// ---- rugs ----
const rugs = new Map();
const watch = new IntersectionObserver(es => es.forEach(e => {
  const r = rugs.get(e.target); r.live = e.isIntersecting; r.dirty = true; if (e.intersectionRatio > .12) r.seen = true;
}), { threshold: [0, .15] });
const size = new ResizeObserver(es => es.forEach(e => {
  const d = Math.min(devicePixelRatio || 1, 2), c = e.target, w = Math.round(e.contentRect.width * d), h = Math.round(e.contentRect.height * d);
  if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; rugs.get(c).dirty = true; }
}));

function hang(canvas, pattern, opt = {}) {
  const goal = opt.goal ?? 1;
  const rug = { canvas, ctx: canvas.getContext("2d"), pattern, tex: RugLoom.texture(pattern), w: pattern.width, h: pattern.height,
    weave: still ? goal : 0, goal, speed: 1.7, px: -99, py: -99, pz: 0, tz: 0, hole: 0, thole: 0, warp: 1, ghost: 1, dirty: true, ...opt };
  canvas.style.aspectRatio = RugLoom.ratio(rug.w, rug.h);
  rugs.set(canvas, rug); watch.observe(canvas); size.observe(canvas);
  canvas.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    rug.px = (e.clientX - r.left) / r.width * (rug.w + 2 * RugLoom.PAD) - RugLoom.PAD;
    rug.py = (e.clientY - r.top) / r.height * (rug.h + 2 * RugLoom.PAD + RugLoom.FRINGE) - RugLoom.PAD;
    rug.tz = 1; rug.dirty = true; if (rug.rub) rug.thole = rug.w * .2;
  });
  for (const ev of ["pointerleave", "pointercancel"]) canvas.addEventListener(ev, () => { rug.tz = rug.thole = 0; rug.dirty = true; });
  return rug;
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 22) return;                                  // about 40 frames a second is plenty for wool
  const dt = Math.min(.1, (now - last) / 1000), ease = k => still ? 1 : 1 - Math.exp(-dt * k), beat = still ? 0 : Beat.pulse();
  last = now;
  for (const r of rugs.values()) {
    if (!r.live || !r.canvas.width || (still && !r.dirty)) continue;
    if (r.seen) { const g = r.goal - r.weave; r.weave = Math.abs(g) < .002 ? r.goal : r.weave + g * ease(r.speed); }
    r.pz = still ? 0 : r.pz + (r.tz - r.pz) * ease(5);
    r.hole += (r.thole - r.hole) * ease(7); if (r.hole < .3) r.hole = 0;
    RugLoom.draw(r, r.ctx, r.canvas.width, r.canvas.height, still ? 2 : now / 1000, beat);
    r.dirty = false;
  }
}

$$("canvas[data-rug]").forEach(async c => {
  const d = c.dataset, p = RUGS[d.rug], img = new Image();
  c.style.aspectRatio = RugLoom.ratio(p.w, p.h);
  img.src = p.src; await img.decode();
  const goal = "loom" in d ? today() : +(d.weave || 1), rug = hang(c, img, { goal, rub: "rub" in d });
  if (d.peek) {
    rug.ghost = .12;                                                // hidden names weave a little further while you look, then come undone
    for (const [ev, g] of [["pointerenter", +d.peek], ["pointerleave", goal]]) c.addEventListener(ev, () => { rug.goal = g; rug.dirty = true; });
  }
  if (rug.rub) {
    rug.warp = 0;
    c.closest("button").addEventListener("click", () => { rug.goal = rug.goal ? 0 : 1; rug.thole = 0; rug.speed = 2.6; rug.dirty = true; });
  }
});
requestAnimationFrame(frame);

// ---- countdown ----
const clock = $("#clock"), two = n => String(n).padStart(2, "0");
function tick() {
  const s = Math.floor((NIGHT - Date.now()) / 1000);
  clock.textContent = s <= 0 ? "Going home? Mazal." : `${Math.floor(s / 86400)} days ${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
tick(); setInterval(tick, 1000);

// ---- music ----
const play = $("#play"), deck = $("#deck");
Beat.onchange(src => {
  play.textContent = src === "ad" ? "After the ad…" : src ? "Pause Discoteca" : "Play Discoteca"; play.classList.toggle("playing", !!src); deck.hidden = src !== "tube" && src !== "ad";
});
play.addEventListener("click", () => {
  // show the box before YouTube builds its player: it hung more often when built hidden
  if (!play.classList.contains("playing")) { deck.hidden = false; play.textContent = "Starting…"; }
  Beat.toggle().catch(() => { deck.hidden = true; play.textContent = "Sound blocked here"; });
});

// ---- weave your name ----
let dye = 0, mine;
const field = $("#name");
function reweave() {
  const pattern = nameRug(field.value.trim() || "مازال", DYES[dye % DYES.length]);
  if (!mine) { mine = hang($("#mine"), pattern, { speed: 2.4 }); return; }
  RugLoom.free(mine.tex);
  Object.assign(mine, { pattern, tex: RugLoom.texture(pattern), weave: still ? 1 : Math.min(mine.weave, .3), dirty: true });
}
document.fonts.load("40px Rakkas").finally(reweave);
field.addEventListener("input", reweave);
$("#dye").addEventListener("click", () => { dye++; reweave(); });

function story() {                                              // 1080 x 1920, ready for an Instagram story
  const c = document.createElement("canvas"), r = document.createElement("canvas"), x = c.getContext("2d");
  c.width = 1080; c.height = 1920; r.width = 820; r.height = Math.round(820 / RugLoom.ratio(mine.w, mine.h));
  RugLoom.draw({ ...mine, weave: 1, pz: 0, hole: 0 }, r.getContext("2d"), r.width, r.height, 2, 0);
  x.fillStyle = "#4e4899"; x.fillRect(0, 0, 1080, 1920); x.drawImage(r, 130, 400);
  x.fillStyle = "#f3eff3"; x.textAlign = "center";
  x.save(); x.translate(465, 225); x.scale(1.5, 1.5); x.fill(new Path2D($("#star").getAttribute("d")), "evenodd"); x.restore();
  x.font = "96px Rakkas"; x.fillText("Going home? Mazal.", 540, 1700);
  x.font = "600 34px Syne"; x.fillText("31 December, Rabat. @mazal.morocco", 540, 1755);
  return c;
}
const card = $("#card"), get = $("a", card), ua = navigator.userAgent;
let file;
$("button", card).addEventListener("click", () => card.close());
card.addEventListener("close", () => URL.revokeObjectURL($("img", card).src));
$("#loom").addEventListener("submit", e => {
  e.preventDefault();
  story().toBlob(b => {
    file = new File([b], get.download, { type: "image/png" }); get.href = $("img", card).src = URL.createObjectURL(file);
    $("p", card).textContent = "Post it on your story with @mazal.morocco."; card.showModal();
  });
});
get.addEventListener("click", e => {
  const blocked = () => $("p", card).textContent = "This app blocks downloads. Open this page in Safari or Chrome, or take a screenshot.";
  // iPhone and iPad: a plain download lands in Files, the share sheet has "Save Image" and Instagram
  if (/iPhone|iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [file] })) {
    e.preventDefault(); navigator.share({ files: [file] }).catch(err => { if (err.name !== "AbortError") blocked(); });
  } else if (/Instagram|FBA[NV]|TikTok|musical_ly|Bytedance|; wv\)/.test(ua)) { e.preventDefault(); blocked(); }
});

// ---- entrances ----
const enter = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); enter.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
$$(".rise").forEach(el => { el.style.setProperty("--i", $$(":scope > .rise", el.parentElement).indexOf(el)); enter.observe(el); });
