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
const K = "#0f1233", O = "#342f80", B = "#2b56cf", P = "#f0a9d3", S = "#33ace4", W = "#f3eff3";
const DYES = [[B, K, W, S, P], [P, B, W, K, S], [K, O, W, S, P], [S, O, W, B, P], [O, P, K, S, B], [W, S, K, B, P]];   // ground, band, letters, two more
let dye = 0, mine;
function nameRug(name, [ground, band, ink, a, b]) {
  const w = 108, h = 150, mid = h / 2, half = 24;
  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const [c, x] = sheet(w, h), dot = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); };
  let seed = [...name.toLowerCase()].reduce((s, ch) => Math.imul(s ^ ch.codePointAt(0), 16777619) >>> 0, 2166136261);
  const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = l => l[Math.floor(rnd() * l.length)];
  // bands of motifs, mirrored above and below the name; the letters of the name decide every one
  let y = 0, was = -1;
  for (const bh of pick([[17, 15, 19], [11, 21, 19], [19, 13, 19], [15, 11, 25], [13, 25, 13], [23, 11, 17]])) {
    let kind; do kind = Math.floor(rnd() * 6); while (kind === was || (kind === 3 && bh < 17) || (kind === 5 && bh < 13)); was = kind;   // stars and eyes need room
    const per = kind === 3 ? pick([18, 27]) : kind === 5 ? 27 : pick([12, 18, 27, 36]), q = Math.min(bh, per) / 2, bg = pick([ground, band, a, b]);
    const [fg, fg2] = [ink, a, b, band].filter(v => v !== bg).sort(() => rnd() - .5);
    for (let j = 0; j < bh; j++) for (let i = 0; i < w; i++) {
      const u = Math.abs(i % per + .5 - per / 2) / (per / 2), v = Math.abs(j + .5 - bh / 2) / (bh / 2), d = u + v;
      const col = j === 0 ? ink : [
        () => d < .35 ? fg2 : d < .85 ? fg : bg,                                  // diamonds
        () => Math.floor((j + Math.abs(i % 12 - 6)) / 3) % 2 ? fg : bg,           // zigzag
        () => j > bh - 5 || (i % 6 < 3 && j > 3) ? fg : bg,                       // combs
        () => Math.sqrt(u * per / 2 / q) + Math.sqrt(v * bh / 2 / q) < 1.1 ? fg : bg,   // our star
        () => Math.floor(i / 3 + Math.floor(j / 3)) % 4 < 2 ? fg : bg,            // steps
        () => { const e = Math.hypot(u * per / 2, v * bh / 2) / (q - 1); return e < .25 ? K : e < .5 ? S : e < .76 ? W : e < 1 ? B : bg === B ? P : bg; },   // blue eyes
      ][kind]();
      dot(i, y + j, col); dot(w - 1 - i, h - 1 - y - j, col);
    }
    y += bh;
  }
  x.fillStyle = band; x.fillRect(0, mid - half, w, half * 2);
  for (let i = 0; i < w; i++) for (let j = 0; j < 4; j++) if (Math.abs(i % 8 - 3.5) < 4 - j) { dot(i, mid - half + j, a); dot(i, mid + half - 1 - j, a); }
  const [, tx] = sheet(w, 48);
  let fs = 46; do tx.font = `${fs}px Rakkas, serif`; while (tx.measureText(name).width > w - 10 && --fs > 8);
  const m = tx.measureText(name); tx.textAlign = "center"; tx.fillText(name, w / 2, 24 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const px = tx.getImageData(0, 0, w, 48).data;
  for (let j = 0; j < 48; j++) for (let i = 0; i < w; i++) if (px[(j * w + i) * 4 + 3] > 110) dot(i, mid - 24 + j, ink);
  return c;
}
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
const card = $("#card");
$("button", card).addEventListener("click", () => card.close());
card.addEventListener("close", () => URL.revokeObjectURL($("img", card).src));
$("#loom").addEventListener("submit", e => {
  e.preventDefault();
  story().toBlob(b => {
    const a = document.createElement("a"); a.href = $("img", card).src = URL.createObjectURL(b); a.download = "my-mazal-rug.png";
    card.showModal(); if (matchMedia("(hover: hover)").matches) a.click();      // computers also get the file
  });
});

// ---- entrances ----
const enter = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); enter.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
$$(".rise").forEach(el => { el.style.setProperty("--i", $$(":scope > .rise", el.parentElement).indexOf(el)); enter.observe(el); });
