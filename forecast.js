/* Car ice forecast logic, shared by the page (window.CarIce) and the evening alert (Node). */
(function (root) {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => (n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(Math.abs(n) < 10 ? 1 : 0).replace(/\.0$/, '');
const pad = n => String(n).padStart(2, '0');
const dayStr = dt => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;

/* Simulates the windshield hour by hour from 18:00 the evening before until the departure hour.
   Frost and glaze build up while the glass is at or below 0 °C and only thaw once the glass warms
   above freezing, so ice that formed at 2:00 still counts at 7:20 unless it melted. */
function analyse(d, opt = {}) {
  const DEP = opt.dep || '07:20', nowMs = opt.nowMs;
  const h = d.hourly, off = d.utc_offset_seconds || 0;
  const loc = new Date((nowMs ?? Date.now()) + off * 1000);
  const [dh, dm] = DEP.split(':').map(Number);
  const nowMin = loc.getUTCHours() * 60 + loc.getUTCMinutes();
  const depDay = nowMin < dh * 60 + dm ? loc : new Date(loc.getTime() + 864e5);
  const isToday = depDay === loc;
  const depDate = dayStr(depDay), eve = dayStr(new Date(depDay.getTime() - 864e5));
  const from = `${eve}T18:00`, to = `${depDate}T${pad(dh)}:00`;
  const rows = [];
  let ice = 0, snowCover = 0, wet = false, maxIce = 0, firstIce = null;
  for (let i = 0; i < h.time.length; i++) {
    const t = h.time[i];
    if (t < from || t > to) continue;
    const T = h.temperature_2m[i], Td = h.dew_point_2m[i], rh = h.relative_humidity_2m[i];
    const cc = (h.cloud_cover[i] ?? 0) / 100, wind = h.wind_speed_10m[i] ?? 0;
    const snow = h.snowfall[i] ?? 0, pr = h.precipitation[i] ?? 0;
    const cool = 3.5 * (1 - .85 * cc) * clamp(1 - (wind - 3) / 22, .15, 1);
    const glass = T - cool;
    if (pr - snow * .7 > .1) wet = true;              // rain or drizzle leaves the glass wet
    const frost = glass <= 0 && (glass <= Td + 1 || rh >= 88);
    let ev = '';
    if (frost) { ice += glass <= -1 ? 1 : .6; ev = 'Frost'; }
    if (wet && glass <= 0) { ice += 1.2; wet = false; ev = 'Glaze'; }
    if (glass > .5) { ice = Math.max(0, ice - (glass - .3) * .6); if (glass > 2) wet = false; }
    snowCover += snow;
    if (T > 1) snowCover = Math.max(0, snowCover - (T - .5) * .25);
    if (ice > .05 && !firstIce) firstIce = t.slice(11, 16);
    maxIce = Math.max(maxIce, ice);
    rows.push({t: t.slice(11, 16), T, Td, rh, cc, wind, snow, glass, ev, ice, snowCover, dep: t === to});
  }
  if (!rows.length) return null;
  const at = rows[rows.length - 1];
  const minT = Math.min(...rows.map(r => r.T)), minG = Math.min(...rows.map(r => r.glass));
  const avgCc = rows.reduce((a, r) => a + r.cc, 0) / rows.length;
  const avgW = rows.reduce((a, r) => a + r.wind, 0) / rows.length;
  const snowSum = rows.reduce((a, r) => a + r.snow, 0);
  let kind, risk;
  if (at.snowCover >= .5) { kind = 'snow'; risk = clamp(Math.round(88 + at.snowCover), 88, 99); }
  else if (at.ice >= 1.5) { kind = 'frost'; risk = clamp(Math.round(60 + at.ice * 8), 60, 98); }
  else if (at.ice >= .4 || (at.glass <= 0 && at.glass <= at.Td + 1.5)) { kind = 'maybe'; risk = clamp(Math.round(30 + at.ice * 20), 30, 59); }
  else { kind = 'clear'; risk = clamp(Math.round((2 - at.glass) * 7), 0, 25); }
  return {rows, at, kind, risk, minT, minG, avgCc, avgW, snowSum, maxIce, firstIce, isToday,
    dep: DEP};
}

function words(a) {
  const DEP = a.dep;
  const at = a.at, dep = DEP, sky = a.avgCc < .3 ? 'a clear sky' : a.avgCc < .7 ? 'patchy cloud' : 'thick cloud';
  const cm = v => v < 1 ? v.toFixed(1) : Math.round(v);
  const since = a.firstIce ? ` It starts forming around ${a.firstIce}.` : '';
  if (a.kind === 'snow') return [`Snow on your car at ${dep}`, `About ${cm(at.snowCover)} cm of snow on the car when you leave${at.ice >= .4 ? ', with ice underneath on the glass' : ''}. Plan 10 to 15 minutes to brush off and scrape.`];
  if (a.kind === 'frost') return [`Frozen windows at ${dep}`, `The glass is about ${fmt(at.glass)} °C when you leave, and the frost from the night has not thawed.${since} Plan 5 to 10 minutes to scrape.`];
  if (a.kind === 'maybe') return [`Light frost at ${dep}`, `Expect a thin film on the glass, which is around ${fmt(at.glass)} °C when you leave.${since} A quick scrape should do.`];
  if (a.maxIce >= .4) return [`Clear windows at ${dep}`, `Some frost forms during the night, but it should be gone by ${dep} with the glass at about ${fmt(at.glass)} °C. No scraping needed.`];
  return [`Clear windows at ${dep}`, `The glass stays above freezing, about ${fmt(at.glass)} °C when you leave, with ${sky}. ${at.glass < 4 && at.Td >= at.glass - 1 ? 'You may see some fog on the glass, but no ice.' : 'No scraping needed.'}`];
}


const api = {analyse, words, fmt, clamp, pad, dayStr};
if (typeof module === 'object' && module.exports) module.exports = api; else root.CarIce = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
