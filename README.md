# JARVIS Wind Card for Home Assistant

A German-language custom Lovelace card for current wind, gusts, wind direction and an hourly forecast, originally built for a personal Home Assistant dashboard.

## Installation

1. Copy `jarvis-wind-card.js` to the Home Assistant configuration directory under `www/`.
2. Add `/local/jarvis-wind-card.js` as a JavaScript module in Settings → Dashboards → Resources.
3. Add a manual dashboard card using your own weather entity (hourly forecasts and wind attributes required):

```yaml
type: custom:jarvis-wind-card
entity: weather.home
title: Wind & Böen
hours: 12
step: 2
max_speed: 120
```

Reload the browser if the resource has been updated. The card consumes Home Assistant's hourly weather forecast via its existing WebSocket connection; it does not request or store API credentials or directly fetch weather data. The original interface labels Open-Meteo and is in German.

## Options

- `entity`: weather entity (required)
- `title`: display title (default: Wind & Böen)
- `hours`: number of forecast hours (1–48, default 12)
- `step`: display interval in hours (default 2)
- `max_speed`: graph scale in km/h (default 120)

Wind and gusts are displayed in km/h. The compass arrow shows **where the wind is blowing toward**, not where it comes from. Missing gust measurements may use the first forecast value and are labelled as a forecast. The card intentionally preserves the original implementation.

## Status

The original card was created in December 2026 and used in a Home Assistant dashboard. The JavaScript from the original saved file passes `node --check`. No private entity IDs, locations, tokens or passwords are included. Actual compatibility with every weather integration or future HA release is not established.

The repository and card type were renamed to JARVIS Wind Card. Existing Home Assistant installations keep their old local resource and type until migrated intentionally; to migrate, copy the new JS file, update the resource URL and change the custom card type as shown above.
