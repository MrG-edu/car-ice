/* Evening alert sender, run by .github/workflows/evening-alert.yml.
   ALERT_CODE (a repository secret written by the app's alert switch) holds the phone's push
   subscription, the app's own VAPID key pair, the place, the departure time and the alert hour.
   No secret: alerts are off. */
const webpush = require('web-push');
const {analyse, words} = require('../forecast.js');

async function main() {
  const raw = (process.env.ALERT_CODE || '').trim();
  if (!raw) { console.log('Alerts are switched off in the app (no ALERT_CODE secret). Nothing to send.'); return; }
  const cfg = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
  const test = process.env.TEST === 'true';
  const tz = cfg.tz || 'Europe/Berlin';
  const sched = (process.env.SCHEDULE || '').trim();
  if (sched && !test) {
    const now = new Date();
    const local = +new Intl.DateTimeFormat('en-GB', {timeZone: tz, hour: '2-digit', hourCycle: 'h23'}).format(now);
    const offset = (local - now.getUTCHours() + 24) % 24;
    const want = ((cfg.hour ?? 19) - offset + 24) % 24;
    const cronHour = +sched.split(/\s+/)[1];
    if (cronHour !== want) { console.log(`This run is for ${cronHour}:00 UTC, the alert is set for ${cfg.hour ?? 19}:00 ${tz}. Skipping.`); return; }
  }
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${(+cfg.lat).toFixed(3)}&longitude=${(+cfg.lon).toFixed(3)}&hourly=temperature_2m,dew_point_2m,relative_humidity_2m,cloud_cover,wind_speed_10m,snowfall,precipitation&timezone=auto&past_days=1&forecast_days=3&wind_speed_unit=kmh`;
  const r = await fetch(u);
  if (!r.ok) throw new Error('Open-Meteo answered ' + r.status);
  const a = analyse(await r.json(), {dep: cfg.dep || '07:20'});
  if (!a) throw new Error('No forecast hours for the night');
  const [title, body] = words(a);
  console.log(`${cfg.name || 'Place'}: ${a.kind} (risk ${a.risk} %). ${title}. ${body}`);
  if (a.kind === 'clear' && !cfg.always && !test) { console.log('Clear windows expected and alerts are set to scraping nights only. No push.'); return; }
  webpush.setVapidDetails('https://mrg-edu.github.io/car-ice/', cfg.vpub, cfg.vpriv);
  try {
    const short = {snow: 'It will snow.', frost: 'Windows will freeze.', maybe: 'Windows will freeze.', clear: 'Windows stay clear.'}[a.kind];
    await webpush.sendNotification(cfg.sub, JSON.stringify({title: (test ? 'Test: ' : '') + short, body: '', url: './'}), {TTL: 6 * 3600, urgency: 'normal'});
    console.log('Push sent.');
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) throw new Error('The phone no longer accepts this subscription. Switch the alert off and on again in the app.');
    throw e;
  }
}
main().catch(e => { console.error(e.message || e); process.exit(1); });
