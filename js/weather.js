import { icon } from './util.js';
export const WPLACES = [
  { n: 'Maskat', lat: 23.61, lon: 58.54 }, { n: 'Nizwa', lat: 22.93, lon: 57.53 }, { n: 'Jebel Akhdar', lat: 23.07, lon: 57.66 },
  { n: 'Wahiba Sands', lat: 22.2, lon: 58.8 }, { n: 'Sur', lat: 22.57, lon: 59.53 }, { n: 'Salalah', lat: 17.02, lon: 54.09 }];
const C = 'oman27-weather';
let cache = {};
try { cache = JSON.parse(localStorage.getItem(C)) || {}; } catch {}
const save = () => { try { localStorage.setItem(C, JSON.stringify(cache)); } catch {} };
const running = {};
async function load(key, url, ttl) {
  const c = cache[key];
  if (c && Date.now() - c.at < ttl) return c;
  return running[key] ??= (async () => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
      if (!r.ok) throw 0;
      cache[key] = { at: Date.now(), d: await r.json() }; save();
      return cache[key];
    } catch { return c ? { ...c, stale: true } : null; }
    finally { setTimeout(() => delete running[key]); }
  })();
}
const k = p => `${(+p.lat).toFixed(2)},${(+p.lon).toFixed(2)}`;
export const forecast = p => load('f' + k(p), `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_sum,uv_index_max,sunrise,sunset&timezone=Asia%2FMuscat&forecast_days=16`, 18e5);
// Messwerte aus demselben Zeitraum ein Jahr vorher
export async function seasonAverage(p) {
  const r = await load('s' + k(p), `https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&start_date=2026-03-21&end_date=2026-04-05&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FMuscat`, 1e11);
  if (!r) return null;
  const avg = a => { a = a.filter(x => x != null); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null; };
  const max = avg(r.d.daily.temperature_2m_max), min = avg(r.d.daily.temperature_2m_min);
  return max == null ? null : { max, min, wet: r.d.daily.precipitation_sum.filter(x => x >= 1).length, n: r.d.daily.time.length };
}
export const sky = (c, isDay = 1) => {
  const t = c === 0 ? 'Klar' : c <= 2 ? 'Leicht bewölkt' : c === 3 ? 'Bewölkt' : c <= 48 ? 'Nebel' : c <= 57 ? 'Niesel' : c <= 67 ? 'Regen' : c <= 77 ? 'Schnee' : c <= 82 ? 'Schauer' : 'Gewitter';
  return { t, i: icon(c <= 1 ? (isDay ? 'sun' : 'moon') : c <= 48 ? 'cloud' : 'rain') };
};
export function warnings(d, i = 0) {
  const w = [];
  if (d.precipitation_sum[i] >= 1) w.push('Regen möglich. Wadis meiden, dort drohen Sturzfluten.');
  if (d.apparent_temperature_max[i] >= 38) w.push('Große Hitze. Draußen nur früh und abends, viel trinken.');
  return w;
}
