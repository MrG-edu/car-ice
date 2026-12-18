# Car ice tonight

Will my car windows be frozen tomorrow morning, or will it snow overnight? This is a single-page web app that answers that one question for where you are, over an animated night scene (falling snow, frost crystals growing in from the edges, a starry sky).

## How it works

- **Location:** browser geolocation on phone or computer. If access is declined, search for a city (Open-Meteo geocoding). The last place is remembered on the device.
- **Weather:** [Open-Meteo](https://open-meteo.com/) hourly forecast, keyless: temperature, dew point, humidity, cloud cover, wind, precipitation and snowfall. Metric units, local time zone.
- **Departure time:** 07:20 by default, changeable on the page and remembered on the device. The answer is about the windshield at that moment.
- **Glass temperature:** on clear, calm nights a windshield radiates heat to the sky and gets colder than the air. The app estimates
  `glass = air − 3.5 °C × (1 − 0.85 × cloud) × windFactor`, where `windFactor` falls from 1 at calm to 0.15 at about 25 km/h.
- **Overnight simulation:** from 18:00 the evening before until the departure hour, hour by hour. Frost builds up when the glass is at or below 0 °C and at or below the dew point (+1 °C margin, or humidity ≥ 88 %); rain followed by freezing glass adds glaze. Ice only thaws once the glass warms above about +0.5 °C, and snow on the car melts once the air is above +1 °C.
- **Verdict at departure:** snow if 0.5 cm or more is still on the car; frozen windows if a solid layer of ice remains; light frost if a thin film remains; otherwise clear (with a note if frost formed overnight but thawed in time).

## Evening alert (optional)

A push notification in the evening, sent by a free scheduled GitHub Action (`.github/workflows/evening-alert.yml`, runs `alerts/send.js` with the same logic as the page from `forecast.js`).

- Switch it on and off in the app (section "Evening alert"). On iPhone this needs iOS 16.4 or later and Car Ice opened from the Home Screen.
- One-time setup: a fine-grained GitHub token for this repo only, with **Secrets** and **Actions** set to read and write, pasted into the app. It stays on the phone.
- Switching on creates the phone's push subscription and a key pair in the browser, encrypts them together with the place, departure time and alert hour, and stores them as the repository secret `ALERT_CODE`. Switching off deletes that secret, and the job then sends nothing.
- The job runs every evening hour and only sends on the run that matches the chosen hour (17:00 to 22:00, Europe/Berlin). By default it only alerts when you will need to scrape; tick "Every evening" for a daily message. "Send a test alert now" starts the job by hand.
- GitHub pauses scheduled jobs after 60 days without commits, so the job updates `.github/keepalive` every 45 days.

## Run it

It is one file, `index.html`, with no build step. Geolocation needs HTTPS or localhost, so either:

- enable **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root) and open `https://<user>.github.io/car-ice/`, or
- run `python3 -m http.server` in this folder and open `http://localhost:8000`.

On a phone, use "Add to Home Screen" for an app-like icon.

## Credits

- Weather and geocoding data: [Open-Meteo.com](https://open-meteo.com/), CC BY 4.0.
- Place name for your coordinates: BigDataCloud free client-side reverse geocoding.
- Photos from Pexels (free licence), colour-graded: frost ferns by Jessica Lewis, snow-covered car by Alexey Demidov, alpine starry night by eberhard grossgasteiger. Falling snow and frost growth are animated on canvas.

MIT licence.
