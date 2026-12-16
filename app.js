// =====================================================
//  ✏️ À PERSONNALISER
// =====================================================
const SURNOMS = ['habibati', '3omri']; // un des deux est choisi au hasard à chaque ouverture
const PRENOM = SURNOMS[Math.floor(Math.random() * SURNOMS.length)]; // laisse '' pour "mon cœur"
const DEPUIS = '2026-06-02';          // date de votre rencontre/mariage, ex : '2021-06-14' (vide = pas de compteur)
const MESSAGES = [
  "Tu me fais sourire sans même essayer 🌸",
  "Une petite fleur pour illuminer ta journée 🌷",
  "Je pense à toi, comme chaque jour 💗",
  "T'es la plus jolie des surprises 🌼",
  "Aujourd'hui, je te souhaite plein de douceur ✨",
  "Avec toi, même les journées simples sont belles 🌿",
  "Tu es ma personne préférée, tout simplement 💞",
  "Merci d'être toi. C'est déjà énorme 🌺",
  "Ton rire, c'est mon son préféré 🎶",
  "Où que tu sois aujourd'hui, je suis avec toi 💌",
  "Tu mérites tout le bonheur du monde 🌎💗",
  "Je suis fier de toi, chaque jour 🌟",
  "Prends soin de toi, tu es précieuse 🫶",
  "Je t'aime un peu plus qu'hier 💕",
  "Si tu lis ça, fais-moi un bisou ce soir 😘",
];
// =====================================================

const $ = id => document.getElementById(id);
const now0 = new Date();
const hour = now0.getHours();
const NIGHT = hour >= 20 || hour < 6;
if (NIGHT) { document.body.classList.add('night'); document.querySelector('meta[name=theme-color]').content = '#241a3d'; }

const nom = PRENOM || 'mon cœur';
$('hello').textContent =
  hour < 6 ? `Douce nuit, ${nom} 🌙` :
  hour < 12 ? `Bonjour ${nom} ☀️` :
  hour < 18 ? `Coucou ${nom} 🌸` :
  hour < 20 ? `Bonne soirée ${nom} 🌷` : `Douce nuit, ${nom} 🌙`;
$('date').textContent = now0.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

if (DEPUIS) {
  const d = Math.floor((now0 - new Date(DEPUIS + 'T00:00:00')) / 86400000);
  if (d > 0) $('days').textContent = `💞 ${d.toLocaleString('fr-FR')} jours avec toi`;
}

// Message du jour, puis un autre à chaque touche sur la carte
let msgIndex = Math.floor((now0.getTime() - now0.getTimezoneOffset() * 60000) / 86400000) % MESSAGES.length;
$('msg').textContent = MESSAGES[msgIndex];
setTimeout(() => $('card').classList.add('show'), 50);

$('card').addEventListener('pointerdown', e => {
  e.stopPropagation();
  msgIndex = (msgIndex + 1) % MESSAGES.length;
  const m = $('msg'), card = $('card');
  m.classList.add('fade');
  setTimeout(() => { m.textContent = MESSAGES[msgIndex]; m.classList.remove('fade'); }, 350);
  card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  heartBurst(e.clientX, e.clientY, 10);
  buzz(15);
});

// =====================================================
//  Animation
// =====================================================
const canvas = $('c');
const ctx = canvas.getContext('2d');
let W, H;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };
const rand = (a, b) => a + Math.random() * (b - a);
const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
const back = t => { t = Math.min(Math.max(t, 0), 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

const PALETTES = [
  ['#ff7aa2', '#ffd0df'], ['#ffa94d', '#ffe0b0'], ['#a98bff', '#e4dbff'],
  ['#ff5c8a', '#ffc1d3'], ['#ffd84d', '#fff4bf'], ['#ffffff', '#ffe6ef'],
];
const MAX_FLOWERS = 140;
const flowers = [];

function addFlower(x, delay = 0) {
  const p = PALETTES[Math.floor(Math.random() * PALETTES.length)];
  flowers.push({
    x, baseY: H + 10, topY: H * rand(0.38, 0.8),
    size: rand(14, 30), petals: 5 + Math.floor(Math.random() * 4),
    shape: Math.random() < 0.5 ? 'round' : 'heart',
    c1: p[0], c2: p[1], t: -delay, sway: rand(0, 6.28), spin: rand(-0.25, 0.25),
    leaf: rand(0.25, 0.55), leafSide: Math.random() < 0.5 ? -1 : 1, fade: 1, dying: false,
  });
  // trop de fleurs → les plus anciennes disparaissent doucement
  const alive = flowers.filter(f => !f.dying);
  if (alive.length > MAX_FLOWERS) alive[0].dying = true;
}

function petalPath(r, shape) {
  ctx.beginPath();
  if (shape === 'round') {
    ctx.ellipse(0, -r * .68, r * .44, r * .72, 0, 0, Math.PI * 2);
  } else {
    // pétale avec une petite encoche (forme de cœur)
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * .65, -r * .35, -r * .55, -r * 1.25, -r * .12, -r * 1.3);
    ctx.quadraticCurveTo(0, -r * 1.18, r * .12, -r * 1.3);
    ctx.bezierCurveTo(r * .55, -r * 1.25, r * .65, -r * .35, 0, 0);
  }
}

function drawFlower(f, time) {
  if (f.t <= 0) return;
  const grow = ease(f.t / 1.6);
  const bloom = back((f.t - 1.1) / 1.1);
  const sw = Math.sin(time * 1.2 + f.sway) * 7 * grow;
  const hx = f.x + sw, hy = f.baseY + (f.topY - f.baseY) * grow;
  const cx = f.x + sw * 0.3, cy = (f.baseY + hy) / 2;
  ctx.globalAlpha = f.fade;

  // tige
  ctx.strokeStyle = NIGHT ? '#5f9a76' : '#79bd88'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(f.x, f.baseY); ctx.quadraticCurveTo(cx, cy, hx, hy); ctx.stroke();

  // feuille
  if (grow > f.leaf + 0.15) {
    const lt = 1 - f.leaf; // position sur la tige
    const lx = (1 - lt) ** 2 * f.x + 2 * (1 - lt) * lt * cx + lt * lt * hx;
    const ly = (1 - lt) ** 2 * f.baseY + 2 * (1 - lt) * lt * cy + lt * lt * hy;
    const ls = 14 * ease((grow - f.leaf - 0.15) / 0.3) * (f.size / 22);
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(f.leafSide * 0.9 + Math.sin(time + f.sway) * 0.08);
    ctx.fillStyle = NIGHT ? '#6aa982' : '#8fd19c';
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(ls * .6, -ls * .5, 0, -ls * 1.6);
    ctx.quadraticCurveTo(-ls * .6, -ls * .5, 0, 0); ctx.fill();
    ctx.restore();
  }

  if (bloom <= 0) { ctx.globalAlpha = 1; return; }
  const r = f.size * bloom;
  const rot = time * f.spin;
  ctx.save(); ctx.translate(hx, hy);
  for (let i = 0; i < f.petals; i++) {
    ctx.save(); ctx.rotate((i / f.petals) * Math.PI * 2 + rot);
    const g = ctx.createLinearGradient(0, 0, 0, -r * 1.3);
    g.addColorStop(0, f.c1); g.addColorStop(1, f.c2);
    ctx.fillStyle = g; petalPath(r, f.shape); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  // cœur de la fleur
  ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.arc(0, 0, r * .28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4a922';
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * .14, Math.sin(a) * r * .14, r * .04, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Pétales qui tombent (le jour) / lucioles et étoiles (la nuit)
const petals = Array.from({ length: NIGHT ? 0 : 24 }, () => ({
  x: rand(0, W), y: rand(0, H), s: rand(4, 9), v: rand(20, 50), ph: rand(0, 6.28),
}));
const stars = Array.from({ length: NIGHT ? 70 : 0 }, () => ({ x: rand(0, 1), y: rand(0, .55), r: rand(.5, 1.6), ph: rand(0, 6.28) }));
const flies = Array.from({ length: NIGHT ? 18 : 0 }, () => ({ x: rand(0, W), y: rand(H * .4, H), ph: rand(0, 6.28), sp: rand(.3, .8) }));

// Petits cœurs
const hearts = [];
function heartBurst(x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI * .9, -Math.PI * .1);
    const v = rand(60, 180);
    hearts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(6, 12), life: 0, max: rand(1.2, 2), c: ['#ff5c8a', '#ff8fb1', '#ffb3c6', '#ff7aa2'][i % 4] });
  }
}
function drawHeart(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * .3);
  ctx.bezierCurveTo(x - s, y - s * .4, x - s * .5, y - s * 1.1, x, y - s * .45);
  ctx.bezierCurveTo(x + s * .5, y - s * 1.1, x + s, y - s * .4, x, y + s * .3);
  ctx.fill();
}

// Fleurs d'intro
const n = Math.max(7, Math.floor(W / 50));
for (let i = 0; i < n; i++) addFlower((i + 0.5) * (W / n) + rand(-12, 12), i * 0.1);

let tapped = false;
addEventListener('pointerdown', e => {
  for (let i = 0; i < 3; i++) addFlower(e.clientX + rand(-30, 30), i * 0.1);
  heartBurst(e.clientX, e.clientY, 5);
  buzz(8);
  if (!tapped) { tapped = true; setTimeout(() => $('hint').classList.add('gone'), 1500); }
});

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min((nowMs - last) / 1000, 0.05); last = nowMs;
  const time = nowMs / 1000;
  ctx.clearRect(0, 0, W, H);

  for (const s of stars) {
    ctx.fillStyle = `rgba(255,240,250,${.35 + .45 * Math.sin(time * 1.5 + s.ph) ** 2})`;
    ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of petals) {
    p.y += p.v * dt; p.x += Math.sin(time + p.ph) * 14 * dt;
    if (p.y > H + 10) { p.y = -10; p.x = rand(0, W); }
    ctx.fillStyle = 'rgba(255,160,195,.65)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s, p.s * .55, time + p.ph, 0, Math.PI * 2); ctx.fill();
  }

  for (let i = flowers.length - 1; i >= 0; i--) {
    const f = flowers[i];
    f.t += dt;
    if (f.dying) { f.fade -= dt * .6; if (f.fade <= 0) { flowers.splice(i, 1); continue; } }
  }
  for (const f of flowers) drawFlower(f, time);

  for (const fl of flies) {
    fl.x += Math.cos(time * fl.sp + fl.ph) * 18 * dt; fl.y += Math.sin(time * fl.sp * 1.3 + fl.ph) * 14 * dt;
    const a = .4 + .6 * Math.sin(time * 2 + fl.ph) ** 2;
    const g = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, 10);
    g.addColorStop(0, `rgba(255,240,150,${a})`); g.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fl.x, fl.y, 10, 0, Math.PI * 2); ctx.fill();
  }

  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.life += dt; if (h.life > h.max) { hearts.splice(i, 1); continue; }
    h.vy += 40 * dt; h.vx *= .98; h.x += h.vx * dt; h.y += h.vy * dt;
    ctx.globalAlpha = 1 - h.life / h.max; ctx.fillStyle = h.c;
    drawHeart(h.x, h.y, h.s);
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- PWA ----
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
