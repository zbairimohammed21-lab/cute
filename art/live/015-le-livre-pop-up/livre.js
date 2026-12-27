// Le livre : pliage, lumière, ombres, gestes, son.
(async () => {
const qs = new URLSearchParams(location.search), cv = document.getElementById('c'), aide = document.getElementById('aide');
const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
if (!gl) { document.body.style.background = '#16262c url(vignette.jpg) center/contain no-repeat'; return; }
await Promise.race([Promise.all([document.fonts.load('700 80px Caveat'), document.fonts.load('700 80px Arabe', 'نتا')]).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);   // la police n'arrête jamais le livre
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, doux = u => (u = clamp(u), u * u * (3 - 2 * u));
const P = 1.5, A = 98 * Math.PI / 180, N = SCENES.length, EP = .006;   // longueur de page, angle ouvert, nombre de scènes, épaisseur d'une page
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => mul(a, 1 / (Math.hypot(...a) || 1));

// ---------- programmes ----------
const VS = `#version 300 es
in vec2 a; uniform vec3 O, X, Y; uniform mat4 VP, LP; out vec2 u; out vec3 w; out vec4 l; uniform vec3 Nn;
void main() { u = a; w = O + X * a.x + Y * a.y; gl_Position = VP * vec4(w, 1.); l = LP * vec4(w + Nn * .007, 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec2 u; in vec3 w; in vec4 l; out vec4 o;
uniform sampler2D T, G, R; uniform sampler2DShadow S; uniform vec3 Nn, L, cle, amb, solide, oeil; uniform float lueur, mode, pli, taille;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 t; vec2 g = w.xy;
  if (mode < .5) { t = texture(T, vec2(u.x, 1. - u.y)); if (t.a < .02) discard; t.rgb /= t.a; g = u * vec2(1., taille) * 3.; }
  else if (mode < 1.5) { t = texture(T, vec2(u.x, 1. - u.y)); if (t.a < .5) discard; t = vec4(solide, 1.); }
  else if (mode < 2.5) t = vec4(solide * (1. - .1 * step(.5, fract(w.y * 160.))), 1.);
  else { vec2 q = w.xz * 26.; float f = sin(q.x * 6.28) * sin(q.y * 6.28); t = vec4(solide * (1. + .035 * f + .05 * (texture(R, w.xz * .9).r - .5)), 1.); }
  vec3 n = Nn, v = normalize(oeil - w); if (dot(n, v) < 0.) n = -n;
  float gr = texture(R, g).r - .5, gx = texture(R, g + vec2(.006, .004)).r - .5;
  float d = dot(n, L), eclair = d > 0. ? d : -d * .3;
  vec3 p = l.xyz / l.w * .5 + .5; float s = 0., a = h(gl_FragCoord.xy) * 6.28;
  for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.) * .0042, b = float(i) * 2.4 + a; s += texture(S, vec3(p.xy + r * vec2(cos(b), sin(b)), p.z - .0008)); }
  s /= 14.; if (d <= 0.) s = .5 + s * .5;
  if (mode > 2.5) s = mix(s, .4, max(smoothstep(.3, -.5, w.z), smoothstep(.36, .49, max(abs(p.x - .5), abs(p.y - .5)))));
  vec3 lum = amb * pli + cle * eclair * s;
  vec3 c = t.rgb * lum * (1. + gr * .1 + (gr - gx) * .55 * step(mode, .5));
  if (mode < .5 && lueur > 0.) { vec4 e = texture(G, vec2(u.x, 1. - u.y)); c = c * (1. - .75 * e.a * lueur) + e.rgb * lueur * 1.2; }
  if (mode > 2.5) c *= mix(1., .32, smoothstep(.9, 3.4, length(w.xz - vec2(-.1, .6))));
  c = c / (1. + max(vec3(0.), c - .82) * .5);
  o = vec4(c * t.a, t.a);
}`;
const VO = `#version 300 es
in vec2 a; uniform vec3 O, X, Y; uniform mat4 LP; out vec2 u; void main() { u = a; gl_Position = LP * vec4(O + X * a.x + Y * a.y, 1.); }`;
const FO = `#version 300 es
precision mediump float; in vec2 u; uniform sampler2D T; uniform float plein; void main() { if (plein < .5 && texture(T, vec2(u.x, 1. - u.y)).a < .5) discard; }`;
function prog(v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u };
}
let vue, omb, texOmbre, fbo, grain, blanc; const TO = 2048;
function texture(src, mip = true, rep = false, ret = false) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, ret); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
}
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function initGL() {
  vue = prog(VS, FS); omb = prog(VO, FO);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  texOmbre = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texOmbre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, TO, TO, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texOmbre, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const g = toile(256, 256), x = g.getContext('2d'), r = hasard(77); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);   // fibres du papier
  for (let i = 0; i < 2600; i++) { const a = r() * TAU, l = 3 + r() * 13, X = r() * 256, Y = r() * 256; x.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.05 + r() * .13})`; x.lineWidth = .5 + r(); for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (X + ox < -20 || X + ox > 276 || Y + oy < -20 || Y + oy > 276) continue; x.beginPath(); x.moveTo(X + ox, Y + oy); x.lineTo(X + ox + Math.cos(a) * l, Y + oy + Math.sin(a) * l); x.stroke(); } }
  grain = texture(g, true, true); const b = toile(1, 1); b.getContext('2d').fillStyle = '#fff'; b.getContext('2d').fillRect(0, 0, 1, 1); blanc = texture(b, false);
}
initGL();

// ---------- pièces ----------
const K = Math.min(1.1, Math.max(.8, innerWidth * Math.min(3, devicePixelRatio || 1) / 1150));
let communs = {};   // flocons et pétales : une seule image pour tous
function decouper(p) {
  if (p.partage && communs[p.partage]) { p.tex = communs[p.partage]; return; }   // dessine une pièce et l'envoie à la carte graphique
  const faire = (f, k) => { const c = toile(p.w * k, p.h * k), x = c.getContext('2d'); x.K = k; x.scale(k, k); x.translate(-p.x, p.sol ? -p.y : p.y + p.h); x.lineJoin = 'round'; f(x); const t = texture(c, true, false, !!p.sol); c.width = c.height = 1; return t; };
  p.tex = faire(p.dessin, K); if (p.partage) communs[p.partage] = p.tex; if (p.lueur) p.glow = faire(p.lueur, K * .5);
}
const PLEIN = { x: 0, y: 0, w: 1000, h: 1500 };
SCENES.forEach((s, i) => {
  s.i = i + 1; s.tire = 0; s.but = 0; s.mur = { ...PLEIN, ...s.mur, plat: 'mur' }; s.sol = { ...PLEIN, ...s.sol, sol: 1 };
  s.pieces.forEach((p, j) => { p.x ??= 0; p.y ??= 0; p.w ??= 1000; p.a = p.v = 0; p.k = 60 + (j * 37 % 50); p.e = 0; p.ve = 0; p.n = j; });
  s.pieces.sort((a, b) => (a.murale ? -1 : a.auSol ? 0 : 1) - (b.murale ? -1 : b.auSol ? 0 : 1) || a.d - b.d);
  s.pieces.forEach(p => { if (p.auSol) p.sol = 1; });
  const g = s.languette;   // la languette dépasse du bord de la page ; elle coulisse vers la droite
  g.piece = { sol: 1, auSol: 1, x: 70, y: 1440, w: 360, h: 150, d: 0, a: 0, v: 0, e: 0, ve: 0, k: 60, onglet: 1, dessin: c => {
    pap(c, g.col, q => { q.roundRect(90, 1456, 300, 104, [10, 10, 44, 44]); }, 9); pap(c, '#fff6e6', q => { q.moveTo(205, 1494); q.lineTo(262, 1494); q.lineTo(262, 1476); q.lineTo(300, 1508); q.lineTo(262, 1540); q.lineTo(262, 1522); q.lineTo(205, 1522); q.closePath(); }, 3); } };
  s.pieces.splice(s.pieces.findIndex(p => !p.murale), 0, g.piece);
});
const couv = { ...COUVERTURE, sol: 1, x: -20, y: -8, w: 1040, h: 1536 };
// Les pages se découpent au fur et à mesure : celles d'à côté sont toujours prêtes, les lointaines rendent leur mémoire
const lots = [[couv], ...SCENES.map(s => [s.mur, s.sol, ...s.pieces])], prete = i => i < 0 || i > N || lots[i].every(q => q.tex), depart = clamp(+qs.get('page') || (qs.has('skip') ? 1 : 0), 0, N);
for (const i of new Set([0, Math.max(1, Math.floor(depart)), Math.max(1, Math.ceil(depart))])) lots[i].forEach(decouper);
function preparer(c) {
  for (const i of [c, c + 1, c - 1, c + 2]) { if (i < 0 || i > N) continue; const q = lots[i].find(q => !q.tex); if (q) { decouper(q); return; } }
  lots.forEach((l, i) => { if (i && Math.abs(i - c) > 2) for (const q of l) if (q.tex) { if (!q.partage) gl.deleteTexture(q.tex); if (q.glow) gl.deleteTexture(q.glow); q.tex = q.glow = null; } });
}
cv.addEventListener('webglcontextlost', e => e.preventDefault());
cv.addEventListener('webglcontextrestored', () => { initGL(); communs = {}; for (const p of lots.flat()) p.tex = p.glow = null; });

// ---------- état ----------
let p = depart, vp = 0, cible = depart, prise = null, t = 0, penX = 0, penY = 0, butX = 0, butY = 0, W = 1, H = 1, touche = false, bouge = false, tirees = 0;
if (qs.has('tire')) SCENES.forEach(s => { s.tire = s.but = clamp(+qs.get('tire') || 0); });
const X = [1, 0, 0], dir = a => [0, Math.sin(a), Math.cos(a)], dessus = a => [0, Math.cos(a), -Math.sin(a)], angle = i => A * doux(p - i);
let cam;
function camera(w, h) {
  const o = doux(p), asp = w / h, el = mix(.98, .5, o) + penY * .07, az = penX * .16, fx = .645, dist = 3.6, larg = Math.max(fx, asp * 1.34);   // assez large pour la page, assez haut pour le décor
  const c = [0, mix(0, .47, o), mix(.72, .52, o)], e = add(c, [Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist]);
  const z = norm(add(e, c, -1)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), n = 1, f = 60, sx = dist / larg, sy = sx * asp;
  const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1], Pm = [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0], M = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += Pm[k * 4 + j] * V[i * 4 + k]; M[i * 4 + j] = s; }
  return { M, e };
}
const ecran = q => { const M = cam.M, w = M[3] * q[0] + M[7] * q[1] + M[11] * q[2] + M[15]; return [(M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12]) / w * W / 2 + W / 2, H / 2 - (M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13]) / w * H / 2]; };
const LUM = norm([-.62, 1.05, .95]);
const LP = (() => { const z = LUM, x = norm(cross([0, 1, 0], z)), y = cross(z, x), c = [0, .45, .5], r = 1.75, M = new Float32Array(16); [x, y, z].forEach((v, i) => { const s = i === 2 ? -1 / 2.6 : 1 / r; for (let k = 0; k < 3; k++) M[k * 4 + i] = v[k] * s; M[12 + i] = -dot(v, c) * s; }); M[15] = 1; return M; })();

// ---------- liste à dessiner ----------
let liste;
const pousse = (q, O, X, Y, o = {}) => liste.push({ q, O, X, Y, n: norm(cross(X, Y)), ...o });
function boite(O, X, Y, Z, col) { pousse(null, add(O, Z), X, Y, { solide: col, mode: 2 }); pousse(null, O, X, Z, { solide: col, mode: 2 }); pousse(null, add(O, Y), X, Z, { solide: col, mode: 2 }); pousse(null, O, Y, Z, { solide: col, mode: 2 }); pousse(null, add(O, X), Y, Z, { solide: col, mode: 2 }); }
function piece(s, q, F, M, base, ouv) {
  if (!q.tex) return;
  const e = q.anim ? q.anim({ t, tire: s.tire, ouv, s }) || {} : {}, m = .001; let S = e.s ?? 1; if (q.pop) S *= Math.max(0, q.e); if (S < .004) return;
  let ax = X, ay, or;
  if (q.sol) { ay = F; or = base; or = add(or, dessusDe(F), .0025 + (q.n || 0) * .0006 + (q.onglet ? .002 : 0)); }
  else { const n = norm(cross(M, X)); /* vers la lectrice */ const nn = dot(n, F) < 0 ? mul(n, -1) : n; ay = add(mul(M, Math.cos(q.a)), nn, Math.sin(q.a)); or = q.murale ? add(base, nn, .004 + q.d * m) : add(base, F, q.d * m); if (e.ry) ax = add(mul(X, Math.cos(e.ry)), nn, Math.sin(e.ry)); }
  const [px, py] = q.pivot || [q.x + q.w / 2, q.y], c = Math.cos(e.r || 0) * S, k = Math.sin(e.r || 0) * S, sens = q.sol ? 1 : 1;
  const ex = add(mul(ax, c), ay, k * sens), ey = add(mul(ay, c), ax, -k * sens);
  let O = add(add(or, X, (px - 500 + (e.dx || 0)) * m), ay, (py + (e.dy || 0)) * m); O = add(add(O, ex, (q.x - px) * m), ey, (q.y - py) * m);
  const XX = mul(ex, q.w * m), YY = mul(ey, q.h * m), lu = q.glow ? (q.eclat ? q.eclat({ t, tire: s.tire }) : s.lum.nuit) : 0;
  if (!q.sol && !q.murale && !e.ry) { const n = norm(cross(XX, YY)); for (const j of [2, 1]) pousse(q, add(O, n, -j * .0022), XX, YY, { mode: 1, solide: q.tranche || [.86, .8, .72], ombre: 0 }); }
  pousse(q, O, XX, YY, { lueur: lu, pli: q.clair || (q.sol ? .92 : q.murale ? .95 : .9), touche: q.touche ? { s, q } : 0 });
}
const dessusDe = F => [0, F[2], -F[1]];
function monter() {
  liste = []; pousse(null, [-30, -.075, -50], [60, 0, 0], [0, 0, 57], { mode: 3, solide: [.13, .235, .26], ombre: 0 });
  const cuir = [.5, .16, .19], reste = N * EP + .012;
  boite([-.525, -.074, -.02], [1.05, 0, 0], [0, 0, P + .045], [0, .014, 0], cuir); boite([-.5, -.06, 0], [1, 0, 0], [0, 0, P], [0, .058, 0], [.93, .88, .79]);
  for (let i = 0; i <= N; i++) {   // les feuilles : 0 = couverture, i = sol de la scène i au recto, mur de la scène i+1 au verso
    const a = i === N ? 0 : angle(i), F = dir(a), n = dessus(a), b = mul(n, (N - i) * EP);
    if (i === 0) { const F0 = F, O = add([-.525, 0, 0], add(b, F0, -.02)); boite(O, [1.05, 0, 0], mul(F0, P + .045), mul(n, .016), cuir); if (p < .98) pousse(couv, add([-.52, 0, 0], add(mul(n, N * EP + .0185), F0, -.008)), [1.04, 0, 0], mul(F0, 1.536), { pli: 1 }); }
    if (i > 0) { const s = SCENES[i - 1], ap = angle(i - 1), ouv = (ap - a) / A; if (ouv > .004 && s.sol.tex) {
      const M = dir(ap), bm = mul(dessus(ap), (N - i + 1) * EP), hn = dessus(ap);
      const Om = add([-.5, 0, 0], bm, .999), Os = add([-.5, 0, 0], add(b, n, .0012));
      pousse(s.mur, add(Om, hn, -.0015), X, mul(M, P), { lueur: s.mur.glow ? s.lum.nuit : 0, pli: .96, mur: 1 });
      pousse(s.sol, Os, X, mul(F, P), { pli: .96, solEntier: 1 });
      for (const q of s.pieces) piece(s, q, F, M, q.murale ? add([0, 0, 0], add(bm, hn, -.002)) : add([0, 0, 0], add(b, n, .0015)), ouv);
    } }
  }
}

// ---------- rendu ----------
function rendre(w, h) {
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, TO, TO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(omb.p); gl.uniformMatrix4fv(omb.u.LP, false, LP); gl.uniform1i(omb.u.T, 0); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
  for (const q of liste) { if (q.ombre === 0) continue; gl.uniform3fv(omb.u.O, q.O); gl.uniform3fv(omb.u.X, q.X); gl.uniform3fv(omb.u.Y, q.Y); gl.uniform1f(omb.u.plein, q.q ? 0 : 1); gl.bindTexture(gl.TEXTURE_2D, q.q ? q.q.tex : blanc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(.01, .02, .025, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(vue.p); const u = vue.u;
  gl.uniformMatrix4fv(u.VP, false, cam.M); gl.uniformMatrix4fv(u.LP, false, LP); gl.uniform3fv(u.L, LUM); gl.uniform3fv(u.oeil, cam.e); gl.uniform1i(u.T, 0); gl.uniform1i(u.G, 1); gl.uniform1i(u.R, 2); gl.uniform1i(u.S, 3);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, grain); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texOmbre);
  // l'ambiance : chaque scène a sa lumière, on glisse de l'une à l'autre en tournant la page
  const k = clamp(p, 0, N), i = Math.floor(k), f = doux(k - i), L0 = i ? SCENES[i - 1].lum : COUVERTURE.lum, L1 = i < N ? SCENES[i].lum : L0; gl.uniform3fv(u.cle, L0.cle.map((v, j) => mix(v, L1.cle[j], f))); gl.uniform3fv(u.amb, L0.amb.map((v, j) => mix(v, L1.amb[j], f)));
  for (const q of liste) {
    gl.uniform3fv(u.O, q.O); gl.uniform3fv(u.X, q.X); gl.uniform3fv(u.Y, q.Y); gl.uniform3fv(u.Nn, q.n[1] < -.2 || (Math.abs(q.n[1]) <= .2 && q.n[2] < 0) ? mul(q.n, -1) : q.n); gl.uniform1f(u.mode, q.mode || 0); gl.uniform1f(u.pli, q.pli || 1); gl.uniform1f(u.lueur, q.lueur || 0); gl.uniform1f(u.taille, q.q ? q.q.h / q.q.w : 1); if (q.solide) gl.uniform3fv(u.solide, q.solide);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.q?.glow || blanc); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.q ? q.q.tex : blanc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// ---------- son : papier froissé et petites notes de boîte à musique ----------
let ac, bruit, filtre, volume;
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function son() {   // le papier passe par la même sortie que la chanson
  if (ac || !window.Chanson?.ac) return; try { ac = Chanson.ac;
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let c = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < .004) c = Math.random(); c *= .9985; d[i] = (Math.random() * 2 - 1) * (.35 + c); }
    bruit = ac.createBufferSource(); bruit.buffer = b; bruit.loop = true; filtre = ac.createBiquadFilter(); filtre.type = 'bandpass'; filtre.frequency.value = 2400; filtre.Q.value = .6; volume = ac.createGain(); volume.gain.value = 0; bruit.connect(filtre).connect(volume).connect(ac.destination); bruit.start();
  } catch (_) { ac = null; }
}
function note(n, v = .11) {   // les notes se taisent sous la chanson
  if (!ac || ac.state !== 'running' || window.Chanson?.joue()) return; const f = 392 * 2 ** (n / 12), t0 = ac.currentTime;
  for (const [m, g, d] of [[1, 1, 1.5], [2.76, .28, .5], [5.4, .1, .22]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * m; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(v * g, t0 + .005); a.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(a).connect(ac.destination); o.start(t0); o.stop(t0 + d + .05); }
}
const buzz = v => { try { navigator.vibrate?.(v); } catch (_) {} };

// ---------- gestes ----------
const scene = () => { const i = Math.round(p); return i > 0 && Math.abs(p - i) < .12 ? SCENES[i - 1] : null; };
const COURSE = 440;   // course de la languette
const posLanguette = s => { const g = s.languette.piece; return ecran([(g.x + 170 + s.tire * COURSE - 500) * .001, (N - s.i) * EP, 1.51]); };
cv.addEventListener('pointerdown', e => {
  touche = true; son(); if (p > .5) geste = t; if (prise) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const s = scene(); prise = { id: e.pointerId, x: e.clientX, y: e.clientY, p, t: performance.now(), d: 0, vy: 0, ly: e.clientY, lt: performance.now() };
  if (s) { const [x, y] = posLanguette(s); if (Math.abs(e.clientX - x) < Math.max(70, W * .19) && Math.abs(e.clientY - y) < 46) { prise.s = s; prise.v0 = s.tire; prise.pas = ecran([(COURSE) * .001, 0, 1.51])[0] - ecran([0, 0, 1.51])[0]; } }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !prise) { butX = (e.clientX / W - .5) * 1.6; butY = (e.clientY / H - .5) * 1.2; }
  if (!prise || e.pointerId !== prise.id) return; const n = performance.now(); prise.d = Math.max(prise.d, Math.hypot(e.clientX - prise.x, e.clientY - prise.y));
  if (prise.s) { prise.s.but = clamp(prise.v0 + (e.clientX - prise.x) / prise.pas); return; }
  if (prise.d < 9) return; prise.vy = mix(prise.vy, (prise.ly - e.clientY) / Math.max(6, n - prise.lt), .4); prise.ly = e.clientY; prise.lt = n;
  if (!prise.axe) prise.axe = Math.abs(e.clientY - prise.y) >= Math.abs(e.clientX - prise.x) ? 'y' : 'x';
  if (prise.axe === 'y') { bouge = true; cible = clamp(prise.p + clamp((prise.y - e.clientY) / (H * .52), -1, 1), -.04, N + .06); } else butX = clamp((prise.x - e.clientX) / W * 2.4, -1, 1);
});
const lache = e => {
  if (!prise || e.pointerId !== prise.id) return; if (p > .5) geste = t; const g = prise; prise = null;
  if (g.s) { const s = g.s; if (g.d < 9) s.but = s.but > .5 ? 0 : 1; else if (s.but > .82) s.but = 1; else if (s.but < .12) s.but = 0; if (s.but === 1) tirees++; return; }
  if (g.d < 9) { toucher(e.clientX, e.clientY); return; }
  if (g.axe === 'y') { const b = Math.round(g.p), de = cible - b; cible = clamp(Math.abs(g.vy) > .45 ? b + Math.sign(g.vy) * (Math.sign(g.vy) === Math.sign(de) ? 1 : 0) : Math.abs(de) > .3 ? b + Math.sign(de) : b, 0, N); } else butX = 0;
};
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache); addEventListener('contextmenu', e => e.preventDefault());
function toucher(x, y) {   // une pichenette sur le papier
  if (p < .3) { cible = 1; bouge = true; return; }
  const s = scene(); if (!s) return;
  for (let i = liste.length - 1; i >= 0; i--) { const q = liste[i]; if (!q.touche) continue; const c = [q.O, add(q.O, q.X), add(add(q.O, q.X), q.Y), add(q.O, q.Y)].map(ecran), xs = c.map(v => v[0]), ys = c.map(v => v[1]); if (x > Math.min(...xs) - 8 && x < Math.max(...xs) + 8 && y > Math.min(...ys) - 8 && y < Math.max(...ys) + 8) { const z = q.touche.q; z.tape = t; z.touche(s); note(NOTES[(z.n * 3) % NOTES.length]); buzz(8); z.v += 2.2; return; } }
  s.pieces.forEach((q, i) => { q.v += (.9 + (i % 3) * .5) * (i % 2 ? 1 : -1); }); note(NOTES[Math.random() * 6 | 0], .05);
}
// pencher le téléphone : le relief se voit (Android ; ailleurs, glisser de côté)
addEventListener('devicemotion', e => { const r = e.rotationRate; if (!r || r.beta === null || prise) return; const d = Math.min(.05, (e.interval > 1 ? e.interval / 1000 : e.interval) || .016); butX = clamp(butX + (r.gamma ?? 0) * d * .035, -1, 1); butY = clamp(butY + (r.alpha ?? 0) * d * .03, -1, 1); });

// ---------- le livre suit la chanson ----------
// Si elle ne touche à rien, chaque page se tourne quand la chanson y arrive, et la languette se tire. Un geste, et c'est elle qui mène ; 25 s sans y toucher, et le livre reprend.
const ATTENTE = +qs.get("attente") || 25; let suit = false, geste = -99;
function suivre() {
  const T = window.Chanson?.joue() && Chanson.tour() === 0 ? Chanson.temps() : -1; suit = T >= 0 && !prise && t - geste > ATTENTE; if (!suit) return;
  let i = 0; while (i < N && T >= TEMPS[i][0]) i++; if (!i || Math.abs(p - Math.round(p)) > .01 || cible !== Math.round(p)) return;
  if (cible !== i) { cible += Math.sign(i - cible); return; } if (T >= TEMPS[i - 1][1] && T < TEMPS[i - 1][1] + 2) SCENES[i - 1].but = 1;
}

// ---------- boucle ----------
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
let avant = performance.now(), pAv = p, cran = 0, dit = '';
function dire(m) { if (m === dit) return; dit = m; if (m) aide.textContent = m; aide.classList.toggle('la', !!m); }
function avancer(dt) {
  t += dt; const f = prise && prise.axe === 'y' ? 260 : 34, am = prise && prise.axe === 'y' ? 30 : 10.5; vp += ((cible - p) * f - vp * am) * dt; p += vp * dt; if (Math.abs(cible - p) < .0004 && Math.abs(vp) < .002) { p = cible; vp = 0; }
  p = clamp(p, -.03, N + .05); { const b = Math.floor(p) + 1, h = Math.ceil(pAv - .001); if (!prete(b)) p = Math.min(p, b - .98); if (h > 1 && p < h - 1 && !prete(h - 1)) p = Math.max(p, h - 1); }
  butX *= Math.exp(-dt * (prise ? 0 : .5)); butY *= Math.exp(-dt * .5); penX += (butX + Math.sin(t * .45) * calme * .22 - penX) * Math.min(1, dt * 5); penY += (butY + Math.sin(t * .33 + 1) * calme * .15 - penY) * Math.min(1, dt * 5);
  const i = Math.ceil(clamp(p, 0, N) - .001);
  SCENES.forEach(s => {
    const ouv = clamp((angle(s.i - 1) - (s.i === N ? 0 : angle(s.i))) / A);
    s.tire += (s.but - s.tire) * Math.min(1, dt * 9); if (Math.abs(s.but - s.tire) < .0005) s.tire = s.but; s.vivre?.({ t, dt, tire: s.tire, ouv }); const l = s.lumiere(s.tire); s.lum = l;
    if (ouv < .003) { if (Math.abs(s.i - p) > 1.4 && !qs.has('tire')) s.but = s.tire = 0; s.pieces.forEach(q => { q.e = q.ve = 0; }); return; }
    for (const q of s.pieces) { q.v += (-q.k * 1.6 * q.a - q.v * 4.2 + (p - pAv) / Math.max(dt, .004) * (q.n % 2 ? 1.5 : 1) * (s.i === Math.ceil(p) ? -1 : 1) * .9) * dt; q.a = clamp(q.a + q.v * dt, -.16, .16); if (q.pop) { const b = ouv > (q.seuil || .8) ? 1 : 0; q.ve += ((b - q.e) * 120 - q.ve * 11) * dt; q.e += q.ve * dt; } }
    if (s.i === i && prise?.s === s || s.tire !== s.but) { const c = Math.floor(s.tire * 9.99); if (c !== cran) { cran = c; note(NOTES[c]); } }
  });
  SCENES.forEach(s => { s.languette.piece.anim = () => ({ dx: s.tire * COURSE + (s.tire < .02 && !tirees && Math.abs(p - s.i) < .02 ? Math.max(0, Math.sin(t * 3)) * 16 : 0) }); });
  if (volume) { const v = Math.abs(vp); volume.gain.setTargetAtTime(Math.min(.16, v * .07), ac.currentTime, .03); filtre.frequency.setTargetAtTime(1500 + Math.min(2600, v * 1300), ac.currentTime, .05); }
  if (Math.floor(pAv + .06) !== Math.floor(p + .06) && Math.abs(p - Math.round(p)) < .1) { buzz(12); [0, 4, 7].forEach((n, k) => setTimeout(() => note(n + 12, .06), k * 70)); }
  pAv = p;
  const s = scene(); dire(p < .05 && !prise ? 'glisse vers le haut pour ouvrir' : s && s.i < 3 && s.tire < .05 && !tirees && !prise ? 'tire la languette' : s && s.i === 1 && s.tire > .9 && !prise ? 'glisse vers le haut pour tourner la page' : '');
}
let qual = 1, lent = 0, vite = 0;
function taille() { const d = Math.min(devicePixelRatio || 1, 2.5) * qual; W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
addEventListener('resize', taille); taille();
function image(n) {
  requestAnimationFrame(image); const ms = n - avant, dt = clamp(ms / 1000, .001, .04); if (prete(Math.round(p) + 1) && ms < 200) { lent = ms > 24 ? lent + 1 : Math.max(0, lent - .5); if (lent > 40 && qual > .55) { qual *= .84; lent = 0; taille(); } }   // image trop lente : on allège avant = n;
  preparer(clamp(Math.round(p), 0, N)); suivre();
  avancer(dt); cam = camera(cv.width, cv.height); monter(); rendre(cv.width, cv.height);
}
SCENES.forEach(s => { s.lum = s.lumiere(s.tire); s.pieces.forEach(q => { if (depart === s.i) q.e = 1; }); });
requestAnimationFrame(image);
window.wallpaper = (w, h) => { const g = [cv.width, cv.height], pe = [penX, penY]; cv.width = w; cv.height = h; penX = penY = 0; if (p < .5) { /* la couverture, telle quelle */ } cam = camera(w, h); monter(); rendre(w, h); const c = toile(w, h); c.getContext('2d').drawImage(cv, 0, 0); [cv.width, cv.height] = g; [penX, penY] = pe; cam = camera(...g); monter(); rendre(...g); return c; };
window.essai = { get etat() { return { p: +p.toFixed(3), cible, tire: SCENES.map(s => +s.tire.toFixed(2)), pretes: lots.map((_, i) => +prete(i)).join(''), auto: suit, chanson: window.Chanson?.etat, pieces: liste?.length, son: ac?.state }; }, languette: () => { const s = scene(); return s && posLanguette(s); }, va: v => { cible = v; } };
})();
