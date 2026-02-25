# Finalization Plan: ProDesk Dashboard Evolution

## 1. Data Transformation Layer (Postgres & FastAPI)

We will move from simple column fetching to **JSONB Unnesting**. This allows us to extract high-fidelity metrics from your n8n-collected payloads without changing the database schema.

* **Metric Conversion:** Implement SQL-level transformation for Germany/CEST compliance.
* **Temperature:** Ensure `numeric` precision is rounded to 1 decimal place.
* **Time:** Use `AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Berlin'` to handle CEST/CET transitions automatically.


* **JSONB Extraction:** * Extract **Air Quality** components: `pm2_5`, `no2`, `o3`, and `co`.
* Extract **Daily Forecasts**: Pull the next 3 days of `temp.max` and `weather_desc` from the `daily` array in the weather payload.


* **API Standardization:** Update the FastAPI `/api/weather` endpoint to return a single, flat JSON object containing both current conditions and the unnested AQI/Forecast data.

## 2. Structural Layout (The "75 / 25 / 20" Grid)

We are moving to a sophisticated dashboard grid using **Tailwind CSS**. The goal is a "fixed-frame" look that prevents scrolling on the Raspberry Pi display.

* **The Main Split (Horizontal):** * **Left Column (75%):** Dedicated Weather & Environment Zone.
* **Right Column (25%):** Productivity Zone (Google Calendar & Tasks placeholder).


* **The Vertical Split (Vertical):**
* **Top Section (80%):** Active Data (Weather, Air Quality, Calendar).
* **Bottom Section (20%):** The "Service Row" (Reserved for Shelly IoT Gauges).


* **Visual Polish:** Transition the color palette to the requested darker, high-contrast theme (Slate-950 background with translucent Slate-900/800 cards).

## 3. Component Hierarchy

| Zone | Priority | Content | Status |
| --- | --- | --- | --- |
| **Hero Card** | Critical | Big Temp, Weather Icon, Real-time Clock | Ready to Style |
| **Environmental** | High | PM2.5, NO2, Humidity, Wind | Needs SQL Unnesting |
| **Productivity** | Medium | Google Calendar (Top), Google Tasks (Bottom) | **Placeholder Only** |
| **IoT Row** | Future | Shelly Device Gauges (Relays, Power, Temp) | **Reserved Space** |

## 4. Implementation Roadmap

1. **Phase 1 (SQL):** Update the FastAPI `main.py` query to unnest the `raw_payload` for AQI and Forecasts.
2. **Phase 2 (CSS):** Implement the complex 12-column Tailwind grid in `App.jsx`.
3. **Phase 3 (Mapping):** Map the new data fields to specific cards on the left 75% of the screen.
4. **Phase 4 (Future):** Integrated Authentication for Google APIs and Webhooks for Shelly devices.
5. **Phase 5 (Validate Implementation):** Validate implemented arrangements and features