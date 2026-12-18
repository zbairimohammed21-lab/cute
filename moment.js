// Le moment présent, pour les œuvres qui réagissent : heure du jour, soleil, météo chez elle, dates importantes.
//
// Dans art.html :  <script src="../../../moment.js"></script>
//   Moment.get().then(m => { … })   (répond en 2,5 s au plus, même hors ligne : la météo vaut alors null)
//
//   m.now        Date (tient compte de la simulation ?at= de fleurs.html)
//   m.phase      'nuit' | 'aube' | 'jour' | 'crepuscule'      m.isNight  true la nuit
//   m.sunrise, m.sunset   Date du lever / coucher du soleil chez elle
//   m.sky        'clair' | 'nuages' | 'brouillard' | 'pluie' | 'neige' | 'orage' | null (inconnu)
//   m.temp       température (°C) ou null
//   m.day        date importante d'aujourd'hui { title, date } ou null      m.is('anniv')  le titre du jour contient « anniv »
//   m.place      { name, lat, lon }
//
// Réglages (moment.json, écrit par l'Atelier) : sa ville (Toulouse par défaut), les dates importantes.
// Tests : ajouter à l'URL de l'œuvre ou de fleurs.html  ?phase=nuit  &sky=neige  &day=Anniversaire  &at=2026-12-24T21:00
(() => {
  const BASE = new URL('.', document.currentScript?.src || location.href).href;
  const params = new URLSearchParams(location.search);
  try { if (parent !== window) for (const [k, v] of new URLSearchParams(parent.location.search)) if (!params.has(k)) params.set(k, v); } catch (_) {}
  const AT = params.get('at'), t0 = Date.now(), atMs = AT ? new Date(AT).getTime() : null;
  const now = () => new Date(atMs ? atMs + (Date.now() - t0) : Date.now());
  const DEFAULT_PLACE = { name: 'Toulouse', lat: 43.6043, lon: 1.4437 };

  // ---- soleil (algorithme de SunCalc, V. Agafonkin, BSD) ----
  const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397;
  const toDays = d => d.valueOf() / dayMs - 0.5 + J1970 - J2000;
  const fromJulian = j => new Date((j + 0.5 - J1970) * dayMs);
  function sunTimes(date, lat, lon) {
    const lw = rad * -lon, phi = rad * lat, d = toDays(date);
    const n = Math.round(d - 0.0009 - lw / (2 * Math.PI));
    const ds = 0.0009 + lw / (2 * Math.PI) + n;
    const M = rad * (357.5291 + 0.98560028 * ds);
    const L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const at = h => {
      const w = Math.acos((Math.sin(h * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
      const Jset = J2000 + (0.0009 + (w + lw) / (2 * Math.PI) + n) + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
      return [fromJulian(Jnoon - (Jset - Jnoon)), fromJulian(Jset)];
    };
    const [sunrise, sunset] = at(-0.833), [dawn, dusk] = at(-6);
    return { sunrise, sunset, dawn, dusk };
  }
  function phaseOf(t, s) {
    if ([s.dawn, s.dusk].some(x => isNaN(x))) { const h = t.getHours(); return h >= 7 && h < 19 ? 'jour' : 'nuit'; }
    if (t < s.dawn || t >= s.dusk) return 'nuit';
    if (t < new Date(+s.sunrise + 45 * 60e3)) return 'aube';
    if (t >= new Date(+s.sunset - 45 * 60e3)) return 'crepuscule';
    return 'jour';
  }

  // ---- météo (Open-Meteo, sans clé) : prévisions horaires gardées 30 min ----
  const SKY = c => c <= 1 ? 'clair' : c <= 3 ? 'nuages' : c <= 48 ? 'brouillard' : c <= 67 || (c >= 80 && c <= 82) ? 'pluie' : c <= 77 || c === 85 || c === 86 ? 'neige' : c >= 95 ? 'orage' : null;
  async function weather(place, t) {
    const key = `moment-meteo-${place.lat},${place.lon}`;
    let w = null;
    try { w = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    if (!w || Date.now() - w.at > 30 * 60e3) {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&hourly=weather_code,temperature_2m&past_days=1&forecast_days=16&timeformat=unixtime&timezone=auto`;
      const r = await fetch(u); if (!r.ok) throw new Error('météo ' + r.status);
      const j = await r.json();
      w = { at: Date.now(), time: j.hourly.time, code: j.hourly.weather_code, temp: j.hourly.temperature_2m };
      try { localStorage.setItem(key, JSON.stringify(w)); } catch (_) {}
    }
    const s = t.valueOf() / 1000;
    if (s < w.time[0] - 3600 || s > w.time[w.time.length - 1] + 3600) return null; // hors des prévisions
    let i = 0; while (i < w.time.length - 1 && Math.abs(w.time[i + 1] - s) <= Math.abs(w.time[i] - s)) i++;
    return { sky: SKY(w.code[i]), temp: Math.round(w.temp[i]) };
  }

  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

  let cache = null;
  async function get() {
    if (cache) return cache;
    return cache = (async () => {
      const t = now();
      const cfg = await timeout(fetch(BASE + 'moment.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})), 2000) || {};
      const place = cfg.place?.lat != null ? cfg.place : DEFAULT_PLACE;
      const sun = sunTimes(new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12), place.lat, place.lon);
      const w = await timeout(weather(place, t).catch(() => null), 2500);
      const today = ymd(t);
      let day = (cfg.days || []).find(d => d.date && (d.yearly === false ? d.date === today : d.date.slice(5) === today.slice(5))) || null;
      if (params.get('day')) day = { title: params.get('day'), date: today };
      const phase = ['nuit', 'aube', 'jour', 'crepuscule'].includes(params.get('phase')) ? params.get('phase') : phaseOf(t, sun);
      const skyP = params.get('sky');
      const m = {
        now: t, phase, isNight: phase === 'nuit', sunrise: sun.sunrise, sunset: sun.sunset,
        sky: skyP || w?.sky || null, temp: skyP ? null : w?.temp ?? null,
        day, place, is: word => !!day && day.title.toLowerCase().includes(String(word).toLowerCase()),
      };
      return m;
    })();
  }
  window.Moment = { get, now };
})();
