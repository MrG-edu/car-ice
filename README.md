# Car ice tonight

Will my car windows be frozen tomorrow morning, or will it snow overnight? This is a single-page web app that answers that one question for where you are, over an animated night scene (falling snow, frost crystals growing in from the edges, a starry sky).

## How it works

- **Location:** browser geolocation on phone or computer. If access is declined, search for a city (Open-Meteo geocoding). The last place is remembered on the device.
- **Weather:** [Open-Meteo](https://open-meteo.com/) hourly forecast, keyless: temperature, dew point, humidity, cloud cover, wind, precipitation and snowfall. Metric units, local time zone.
- **Window:** tonight 18:00 to 09:00 tomorrow (or now until 09:00 if it is already past midnight).
- **Glass temperature:** on clear, calm nights a windshield radiates heat to the sky and gets colder than the air. The app estimates
  `glass = air − 3.5 °C × (1 − 0.85 × cloud) × windFactor`, where `windFactor` falls from 1 at calm to 0.15 at about 25 km/h.
- **Frost** for an hour when the glass is at or below 0 °C and at or below the dew point (+1 °C margin) or humidity is 88 % or more. Glass that drops below 0 °C after rain counts as glaze.
- **Verdict:** snow night if forecast snowfall is 0.5 cm or more; frozen windows if two or more frost hours (or one with glass ≤ −1 °C); possible light frost if one frost hour or glass ≤ 1 °C; otherwise clear.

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
