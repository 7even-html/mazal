// The pattern of a rug with a name in it: used by "Weave your name" and by every ticket.
const K = "#0f1233", O = "#342f80", B = "#2b56cf", P = "#f0a9d3", S = "#33ace4", W = "#f3eff3";
const DYES = [[B, K, W, S, P], [P, B, W, K, S], [K, O, W, S, P], [S, O, W, B, P], [O, P, K, S, B], [W, S, K, B, P]];   // ground, band, letters, two more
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
