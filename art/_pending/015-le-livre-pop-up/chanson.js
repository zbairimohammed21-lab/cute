// La chanson, dans la Dynamic Island
{
const CHANSON = { titre: 'نتا و أنا', artiste: 'حكايتنا', volume: .85, debut: 0, tour: 285.6 };
const $ = q => document.querySelector(q), ile = $('#ile'), traits = [...document.querySelectorAll('#eq i')], barre = $('#barre i'), icones = document.querySelectorAll('#pause path'), sous = $('#titre span');
$('#titre b').textContent = CHANSON.titre;
let ac = null, morceau = null, source = null, gain = null, oreille = null, bandes = null, t0 = 0, place = 0, arret = false, ileT = 0;
const FIN = CHANSON.debut + CHANSON.tour, joue = () => !!source && ac.state === 'running';
const ici = () => { if (!source) return place; const p = place + ac.currentTime - t0; return p < FIN ? p : CHANSON.debut + (p - CHANSON.debut) % CHANSON.tour; };
const forme = (f, ms) => { ile.classList.toggle('notif', f === 'notif'); ile.classList.toggle('grand', f === 'grand'); clearTimeout(ileT); if (ms) ileT = setTimeout(forme, ms, ''); };
const affiche = () => { const j = joue(); icones.forEach(k => k.setAttribute('d', j ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z')); sous.textContent = CHANSON.artiste + (j || arret ? '' : " · touche l'écran"); };
function chanter() {
  if (!morceau || source || arret || ac.state !== 'running') return;
  source = ac.createBufferSource(); gain = ac.createGain(); oreille = ac.createAnalyser(); oreille.fftSize = 256; oreille.smoothingTimeConstant = .7; bandes = new Uint8Array(128);
  source.buffer = morceau; source.loop = true; source.loopStart = CHANSON.debut; source.loopEnd = FIN;
  gain.gain.setValueAtTime(0, ac.currentTime); gain.gain.linearRampToValueAtTime(CHANSON.volume, ac.currentTime + .2); source.connect(gain).connect(oreille).connect(ac.destination); source.start(0, place); t0 = ac.currentTime; affiche();
}
function taire() { if (!source) return; place = ici(); gain.gain.setTargetAtTime(0, ac.currentTime, .04); source.stop(ac.currentTime + .25); source = null; affiche(); }
// iPhone en mode silencieux : la page se déclare « lecteur de musique » ; un blanc joué par un vrai lecteur audio fait pareil sur les iOS plus anciens
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const musique = () => { for (const w of [window, parent]) try { if (w.navigator.audioSession) w.navigator.audioSession.type = 'playback'; } catch (e) {} };
let blanc = null;
if (IOS) { const n = 8000, d = new DataView(new ArrayBuffer(44 + n)), t = (o, m) => [...m].forEach((k, i) => d.setUint8(o + i, k.charCodeAt(0))); t(0, 'RIFF'); d.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); t(36, 'data'); d.setUint32(40, n, true); for (let i = 0; i < n; i++) d.setUint8(44 + i, 128); blanc = new Audio(URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' }))); blanc.loop = true; blanc.setAttribute('playsinline', ''); }
const reveil = () => {
  if (blanc && !document.hidden && !arret && blanc.paused) blanc.play().catch(() => {});
  if (ac && !document.hidden) ac.resume().then(chanter, () => {}); };
// le navigateur n'autorise le son qu'au premier geste (quand le doigt se lève, sur Android)
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, reveil, true);
document.addEventListener('visibilitychange', () => { if (ac) if (document.hidden) { ac.suspend(); blanc?.pause(); } else reveil(); });
const bascule = () => { if (joue()) { arret = true; taire(); blanc?.pause(); } else { arret = false; reveil(); } affiche(); };
ile.addEventListener('click', e => { if (e.target.closest('#pause')) { bascule(); forme('grand', 5000); } else forme(ile.classList.contains('grand') ? '' : 'grand', 5000); });
function danser() {
  const j = joue(); if (j) oreille.getByteFrequencyData(bandes);
  traits.forEach((b, i) => b.style.transform = `scaleY(${j ? Math.max(.16, Math.min(1, Math.pow(bandes[[2, 6, 14, 28][i]] / 235, 2) * 1.1)).toFixed(2) : .16})`);
  if (ile.classList.contains('grand')) barre.style.transform = `scaleX(${(ici() / FIN).toFixed(3)})`; requestAnimationFrame(danser);
}
window.Chanson = { joue, temps: ici, tour: () => source ? Math.floor((place + ac.currentTime - t0) / FIN) : 0, sauter: p => { taire(); place = p; chanter(); }, get etat() { return { p: +ici().toFixed(1), joue: joue(), pret: !!morceau, ctx: ac?.state }; } };
(async () => {
  try {
    musique(); ac = new AudioContext({ sampleRate: 32000 }); window.Chanson.ac = ac; ac.addEventListener('statechange', () => { chanter(); affiche(); });
    for (let n = 0; !morceau; n++) try { const r = await fetch('chanson.mp3'); if (!r.ok) throw Error(r.status); morceau = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { if (n > 7) throw e; await new Promise(z => setTimeout(z, 1500 * (n + 1))); }   // réseau coupé : on redemande chanter(); affiche(); danser(); setTimeout(() => { ile.classList.add('la'); forme('notif', 6000); }, 500);
  } catch (e) { console.warn('chanson indisponible', e); } // sans elle, le livre marche quand même
})();
}
