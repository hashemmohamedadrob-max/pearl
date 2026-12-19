const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const hint = document.getElementById("hint");
const modeBtn = document.getElementById("mode");
const rnd = (a, b) => a + Math.random() * (b - a);

let W, H, DPR, S = 1, zoom = 1, bg;
let ox = 0, oy = 0, tx = 0, ty = 0;
let ry = 0, ryT = 0, rx = 0.28, rxT = 0.28, vy = 0;
let mode = "rotate";

let stars = [];
function makeStars() {
  const n = Math.floor((W * H) / 7000);
  stars = Array.from({ length: n }, () => ({
    x: rnd(0, W), y: rnd(0, H), r: rnd(0.4, 1.8),
    ph: rnd(0, 6.28), sp: rnd(0.001, 0.004), vy: rnd(0.02, 0.08),
    pink: Math.random() < 0.45
  }));
}
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  S = H / 760;
  bg = ctx.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, Math.max(W, H) * 0.75);
  bg.addColorStop(0, "#2a0716");
  bg.addColorStop(0.5, "#10020a");
  bg.addColorStop(1, "#000");
  makeStars();
}
addEventListener("resize", resize);

/* ألوان جاهزة بـ 6 درجات حسب العمق */
const cache = new Map();
function shades(h, s, l) {
  h = ((Math.round(h / 3) * 3) % 360 + 360) % 360;
  s = Math.round(s / 5) * 5;
  l = Math.max(4, Math.round(l));
  const key = h + "," + s + "," + l;
  let a = cache.get(key);
  if (!a) {
    a = [];
    for (let b = 0; b < 6; b++) a.push(`hsl(${h},${s}%,${Math.round(l * (0.55 + 0.09 * b))}%)`);
    cache.set(key, a);
  }
  return a;
}
const green = (l1, l2) => shades(rnd(105, 135), rnd(60, 78), rnd(l1, l2));
const DEW = shades(350, 60, 92);

class P {
  constructor(x, y, z, c, s, d, dew) {
    this.x3 = x; this.y3 = y; this.z3 = z;
    this.c = c; this.s = s; this.d = d; this.dew = dew || false;
    this.x = rnd(0, innerWidth); this.y = rnd(0, innerHeight);
    this.gx = 0; this.gy = 0; this.k = 1; this.b = 0;
    this.ph = rnd(0, 6.28);
  }
}
const pts = [];
const STEM_H = 330, HS = 0.95;
const stemX = y => 14 * Math.sin(y / STEM_H * 2.4);

function makeStem() {
  for (let i = 0; i < 2600; i++) {
    const t = Math.random(), y = t * STEM_H, a = rnd(0, 6.283);
    const r = rnd(2.6, 4.2) * (1 - 0.25 * t);
    pts.push(new P(stemX(y) + Math.cos(a) * r, y, Math.sin(a) * r,
      green(22, 42), rnd(1.6, 2.6), y * 4 + rnd(0, 400)));
  }
  [[60, 0.5], [110, 3.6], [170, 2.2], [225, 5.2]].forEach(([y, a]) => {
    for (let i = 0; i < 40; i++) {
      const t = Math.random(), r = 4 + 8 * t, sp = (1 - t) * 1.6;
      pts.push(new P(stemX(y) + Math.cos(a) * r + rnd(-sp, sp), y + t * 4 + rnd(-sp, sp),
        Math.sin(a) * r + rnd(-sp, sp), shades(10, 50, rnd(24, 34)), 1.6, y * 4 + 600));
    }
  });
}

function makeLeaf(y0, psi, len, wid, delay) {
  const dx = Math.cos(psi), dz = Math.sin(psi), sx2 = -dz, sz2 = dx;
  const x0 = stemX(y0) + dx * 3, z0 = dz * 3;
  for (let i = 0; i < 1000; i++) {
    const t = Math.pow(Math.random(), 0.9), al = len * t;
    const half = wid * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.02)), 0.75);
    const u = rnd(-1, 1), w = u * half;
    const vein = Math.abs(u) < 0.06;
    const y = y0 + al * 0.42 - t * t * len * 0.26 + Math.abs(w) * 0.22;
    pts.push(new P(x0 + dx * al + sx2 * w, y, z0 + dz * al + sz2 * w,
      vein ? shades(120, 60, 48) : green(20, 38), rnd(1.5, 2.4), delay + al * 5 + rnd(0, 300)));
  }
}

function makeCalyx(hx, hy) {
  for (let i = 0; i < 260; i++) {
    const a = rnd(0, 6.283), e = rnd(-1.2, 1.0), r = Math.cos(e) * rnd(6, 11);
    pts.push(new P(hx + Math.cos(a) * r, hy - 3 + Math.sin(e) * 9, Math.sin(a) * r,
      green(24, 36), rnd(1.6, 2.4), 2500 + rnd(0, 200)));
  }
  for (let j = 0; j < 5; j++) {
    const a = j * 1.2566 + 0.3, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < 130; i++) {
      const t = Math.random(), r = 8 + 30 * t, y = hy + 3 - 24 * t + 9 * t * t * t;
      const w = rnd(-1, 1) * 5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.05)), 0.7);
      pts.push(new P(hx + ca * r - sa * w, y, sa * r + ca * w,
        green(22 + t * 14, 34 + t * 14), rnd(1.5, 2.3), 2500 + t * 150 + rnd(0, 200)));
    }
  }
}

/* رأس الوردة: بتلات بالزاوية الذهبية 137.5° */
function makeHead() {
  const hx = stemX(STEM_H), hy = STEM_H, N = 34, GA = 2.39996;
  makeCalyx(hx, hy);
  for (let n = 0; n < N; n++) {
    const k = n / (N - 1), a0 = n * GA, o = Math.pow(k, 1.1);
    const rb = 4 + 18 * k, L = 40 + 14 * k;
    const tilt = 0.12 + o * 1.0, span = 2.4 + 0.3 * (1 - k);
    const cnt = Math.round(230 + 170 * k);
    for (let i = 0; i < cnt; i++) {
      let v = Math.pow(Math.random(), 0.75), u = rnd(-1, 1);
      const rim = Math.random() < 0.18;
      if (rim) { if (Math.random() < 0.5) v = 1; else u = u < 0 ? -1 : 1; }
      const wv = 0.15 + 0.85 * Math.sqrt(Math.max(0, 1 - v * v * v));
      const th = a0 + u * span / 2 * wv;
      const rr = (rb + L * v * Math.sin(tilt) + o * 10 * v * v + Math.abs(u) * wv * 3 * o) * HS;
      const yy = (3 + L * v * Math.cos(tilt) - o * 14 * v * v * v + Math.abs(u) * wv * 4 * (1 - o)) * HS;
      const l = 14 + 22 * v + (rim ? 10 : 0) + 6 * k + rnd(-2.5, 2.5);
      const dew = !rim && v > 0.55 && Math.random() < 0.012;
      pts.push(new P(hx + Math.cos(th) * rr, hy + yy, Math.sin(th) * rr,
        dew ? DEW : shades(rnd(-8, 4), rnd(84, 96), l),
        rnd(1.7, 2.7), 2600 + n * 75 + v * 200 + rnd(0, 150), dew));
    }
  }
}

makeStem();
makeLeaf(90, 0.2, 105, 26, 1500);
makeLeaf(150, Math.PI + 0.3, 110, 27, 1900);
makeLeaf(210, 2.6, 95, 24, 2200);
makeHead();
resize();

/* لمسات رومانسية: بتلات وقلوب */
function newFall(init) {
  return { x: rnd(0, innerWidth), y: init ? rnd(0, innerHeight) : -20,
    vx: rnd(-0.25, 0.25), vy: rnd(0.35, 0.9), r: rnd(0, 6.28), vr: rnd(-0.03, 0.03),
    s: rnd(4, 8), ph: rnd(0, 6.28), a: rnd(0.35, 0.8) };
}
const falls = Array.from({ length: 26 }, () => newFall(true));
const hearts = [];
let lastHeart = 0;
const bins = [[], [], [], [], [], []];

function loop(now) {
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (const s of stars) {
    s.y -= s.vy;
    if (s.y < -5) { s.y = H + 5; s.x = rnd(0, W); }
    ctx.globalAlpha = 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(now * s.sp + s.ph));
    ctx.fillStyle = s.pink ? "#ff9ec4" : "#ffffff";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;

  /* حركة الوردة بإرادتك فقط */
  if (!drag && Math.abs(vy) > 0.0005) { ryT += vy; vy *= 0.9; }
  ry += (ryT - ry) * 0.18; rx += (rxT - rx) * 0.18;
  ox += (tx - ox) * 0.2; oy += (ty - oy) * 0.2;

  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
  const bx = W / 2 + ox, by = H * 0.9 + oy, sc = S * zoom;

  /* هالة وردية خلف الوردة */
  const hz = -stemX(STEM_H) * sy;
  const hk = 700 / (700 - ((STEM_H + 20 - 170) * sx + hz * cx));
  const hX = bx + (stemX(STEM_H) * cy) * hk * sc;
  const hY = by - (((STEM_H + 20 - 170) * cx - hz * sx) + 170) * hk * sc;
  ctx.globalCompositeOperation = "lighter";
  const gl = ctx.createRadialGradient(hX, hY, 0, hX, hY, 210 * sc);
  gl.addColorStop(0, "rgba(255,40,90,0.22)");
  gl.addColorStop(1, "rgba(255,40,90,0)");
  ctx.fillStyle = gl;
  ctx.fillRect(hX - 220 * sc, hY - 220 * sc, 440 * sc, 440 * sc);
  ctx.globalCompositeOperation = "source-over";

  /* نقط الوردة */
  for (const b of bins) b.length = 0;
  const dews = [];
  for (const p of pts) {
    const x1 = p.x3 * cy + p.z3 * sy, z1 = -p.x3 * sy + p.z3 * cy;
    const yy = p.y3 - 170;
    const y2 = yy * cx - z1 * sx, z2 = yy * sx + z1 * cx;
    const k = 700 / (700 - z2);
    p.gx = bx + x1 * k * sc; p.gy = by - (y2 + 170) * k * sc; p.k = k;
    p.b = Math.max(0, Math.min(5, Math.floor((z2 + 110) / 36)));
    if (now < p.d) continue;
    const f = (now - p.d < 2200) ? 0.05 : 0.55;
    p.x += (p.gx - p.x) * f; p.y += (p.gy - p.y) * f;
    if (p.dew) dews.push(p); else bins[p.b].push(p);
  }
  for (let b = 0; b < 6; b++) {
    for (const p of bins[b]) {
      ctx.fillStyle = p.c[b];
      const s = p.s * p.k * sc;
      ctx.fillRect(p.x, p.y, s, s);
    }
  }
  for (const p of dews) {
    ctx.fillStyle = `rgba(255,240,245,${0.35 + 0.65 * Math.abs(Math.sin(now * 0.003 + p.ph))})`;
    const s = 2.6 * p.k * sc;
    ctx.fillRect(p.x, p.y, s, s);
  }

  /* بتلات بتنزل */
  for (let i = 0; i < falls.length; i++) {
    const f = falls[i];
    f.x += f.vx + Math.sin(now * 0.001 + f.ph) * 0.35; f.y += f.vy; f.r += f.vr;
    if (f.y > H + 20) falls[i] = newFall(false);
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.r);
    ctx.fillStyle = `rgba(200,20,55,${f.a})`;
    ctx.beginPath(); ctx.ellipse(0, 0, f.s, f.s * 0.55, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  /* قلوب بتطلع */
  if (now > 5000 && now - lastHeart > 900 && hearts.length < 14) {
    lastHeart = now;
    hearts.push({ x: rnd(W * 0.1, W * 0.9), y: H + 20, vy: rnd(0.5, 1.1), s: rnd(14, 26), ph: rnd(0, 6.28) });
  }
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.y -= h.vy; h.x += Math.sin(now * 0.002 + h.ph) * 0.4;
    if (h.y < -30) { hearts.splice(i, 1); continue; }
    ctx.font = h.s + "px serif";
    ctx.fillStyle = `rgba(255,105,150,${Math.min(0.7, h.y / H * 1.2)})`;
    ctx.fillText("♥", h.x, h.y);
  }
  requestAnimationFrame(loop);
}

/* التحكم */
let drag = false, lx = 0, ly = 0;
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function hideHint() { hint.style.opacity = 0; }

canvas.addEventListener("pointerdown", e => {
  drag = true; lx = e.clientX; ly = e.clientY; vy = 0;
  canvas.setPointerCapture(e.pointerId); hideHint();
});
canvas.addEventListener("pointermove", e => {
  if (!drag) return;
  const dx = e.clientX - lx, dy = e.clientY - ly;
  lx = e.clientX; ly = e.clientY;
  if (mode === "rotate" && !e.shiftKey) {
    ryT += dx * 0.011; vy = dx * 0.011;
    rxT = clampN(rxT + dy * 0.006, -0.5, 0.9);
  } else {
    tx = clampN(tx + dx, -W / 2, W / 2);
    ty = clampN(ty + dy, -H * 0.85, H * 0.1);
  }
});
canvas.addEventListener("pointerup", () => { drag = false; });
canvas.addEventListener("wheel", e => {
  zoom = clampN(zoom * (e.deltaY < 0 ? 1.08 : 0.93), 0.5, 2);
}, { passive: true });
canvas.addEventListener("dblclick", () => {
  tx = ty = 0; ryT = 0; rxT = 0.28; zoom = 1; vy = 0;
});
modeBtn.addEventListener("click", () => {
  mode = mode === "rotate" ? "move" : "rotate";
  modeBtn.textContent = mode === "rotate" ? "🔄 وضع التدوير" : "✋ وضع التحريك";
  hideHint();
});
addEventListener("keydown", e => {
  const k = e.key;
  if (!k.startsWith("Arrow")) return;
  e.preventDefault(); hideHint();
  if (mode === "rotate") {
    if (k === "ArrowLeft") ryT -= 0.25;
    if (k === "ArrowRight") ryT += 0.25;
    if (k === "ArrowUp") rxT = clampN(rxT - 0.12, -0.5, 0.9);
    if (k === "ArrowDown") rxT = clampN(rxT + 0.12, -0.5, 0.9);
  } else {
    if (k === "ArrowLeft") tx -= 40;
    if (k === "ArrowRight") tx += 40;
    if (k === "ArrowUp") ty -= 40;
    if (k === "ArrowDown") ty += 40;
    tx = clampN(tx, -W / 2, W / 2); ty = clampN(ty, -H * 0.85, H * 0.1);
  }
});

requestAnimationFrame(loop);