# Weather Dashboard Implementation Plan

## 1. Overview

Transform the weather display into a comprehensive, information-dense dashboard without scrolling. The layout optimizes for Raspberry Pi kiosk displays with fixed-height constraints.

---

## 2. Layout Architecture

### Main Container
- **Dimensions:** 75% width × 80% height of viewport
- **No scrolling:** All content must fit in viewport
- **Max font size:** 36px

### Layout Zones

```
┌─────────────────────────────────────────────────┐
│  DateTime (German CEST) - Top Right             │
├─────────────────────────────────────────────────┤
│ [Day 0] [Day +1] [Day +2] [Day +3] [Day +4]   │
│ [Day +5] [Day +6] [Reserved]                   │
│ 7-box row with min/max temps & descriptions    │
├─────────┬─────────┬───────────────────────────┤
│ 15%     │ 15%     │ 70%                       │
│ Sunrise │ Sunset  │                           │
│ Wind    │Humidity │  24-Hour Chart            │
│ UV      │Pressure │  Temp (red) +             │
│ AQI     │Visibility│ Perception (blue cols)   │
│         │         │                           │
└─────────┴─────────┴───────────────────────────┘
```

---

## 3. Data Requirements

### Backend API Response Extensions

**New fields to extract from `raw_payload` (JSONB):**

#### Current Conditions (expanded)
- `sunrise` - Unix timestamp (convert to HH:MM)
- `sunset` - Unix timestamp (convert to HH:MM)
- `wind_gust` - m/s
- `uvi` - UV index (0-11+ scale)
- `vis` - Visibility in meters
- `pressure` - hPa
- `alert` - Severe weather alert (optional)

#### Daily Forecast (7 days)
- `daily[0].temp.min` - Min temperature
- `daily[0].temp.max` - Max temperature
- `daily[0].weather[0].description` - Weather condition
- `daily[0].weather[0].icon` - Icon code

#### Hourly Forecast (next 24 hours)
- `hourly[0..23]` array with:
  - `dt` - Unix timestamp
  - `temp` - Temperature
  - `rain` - Precipitation probability (0-100%)
  - `precipitation` - Cumulative precipitation (mm)

#### Air Quality (current)
- `air_quality.aqi` - AQI index (1-5 scale or 0-500)

---

## 4. Frontend Components

### A. Weather Header
- Left: None (reserved for right-side integration)
- Right: DateTime display (German format: `Do., 24. Februar 2026 / 15:30:45 CET`)

### B. 7-Day Mini Cards (Row)
Each card (equal width):
- **Day label:** Text size 12px (e.g., "Heute", "Morgen", "+2", "+3", etc.)
- **Max temp:** 24px bold, orange text
- **Min temp:** 16px, slate text
- **Description:** 11px, title-cased
- **Background:** Dark slate with border

### C. Three-Column Data Grid

#### Left Column (15%) - Sun & Sky Metrics
- **Sunrise:** 🌅 Icon + HH:MM
- **Wind:** 💨 Current m/s + gust m/s
- **UV Index:** ☀️ Index value (1-11+)
- **AQI:** 🌫️ Index value (text label)

#### Middle Column (15%) - Atmospheric Metrics
- **Sunset:** 🌇 Icon + HH:MM
- **Humidity:** 💧 Percentage
- **Pressure:** 📊 hPa value
- **Visibility:** 👁️ km (converted from meters)

#### Right Column (70%) - 24-Hour Chart
- **X-axis:** Hourly time labels (0h, 3h, 6h, 9h, 12h, 15h, 18h, 21h, 24h)
- **Y-axis Left:** Temperature (°C)
- **Y-axis Right:** Precipitation (%)
- **Geom 1:** Red line for temperature trend
- **Geom 2:** Blue bars for precipitation probability
- **Interactive:** Hover tooltips (optional)

---

## 5. Implementation Steps

### Phase 1: Backend Enhancement
1. Extend FastAPI `/api/weather` endpoint to extract:
   - Sunrise/Sunset times
   - Wind gust, UV index, visibility, pressure
   - 7-day forecast (min/max temps)
   - 24-hour hourly data (temp, precipitation)
   - Current AQI index

2. SQL modifications:
   - Extract from `raw_payload.current` (sunrise, sunset, uvi, vis, pressure, wind_gust)
   - Extract from `raw_payload.daily[0..6]` (7-day forecast)
   - Extract from `raw_payload.hourly[0..23]` (24-hour chart data)
   - Extract from `raw_payload.air_quality.aqi` (AQI index)

### Phase 2: Frontend Component Refactor
1. Remove: Old simple weather card layout
2. Create: New `WeatherDashboard` parent component
3. Create: Subcomponents:
   - `DateTimeHeader` - German datetime display
   - `SevenDayCards` - 7-day mini cards row
   - `MetricsGrid` - Left/middle column metrics
   - `HourlyChart` - 24-hour temperature/precipitation chart

### Phase 3: Chart Implementation
1. Install: `recharts` (lightweight React charting library)
2. Implement: Dual-axis chart with:
   - Temperature line (red)
   - Precipitation bars (blue)
   - X-axis: Hourly time labels
   - Responsive sizing (70% width constraint)

### Phase 4: Styling & Layout
1. Tailwind grid layout (70% left, 30% right for sidebar)
2. Font sizing constraints (max 36px)
3. Fixed height, no scroll
4. Color scheme: Slate-950 background with high-contrast accents

### Phase 5: Validation
1. Test with dummy data
2. Verify no scrolling occurs
3. Check responsive behavior on different screen sizes
4. Validate all data fields populated correctly

---

## 6. Data Type Conversions

| Field | Source Type | Target Type | Conversion |
|-------|------------|------------|------------|
| sunrise | Unix timestamp | Time string | `datetime.utcfromtimestamp().strftime("%H:%M")` |
| sunset | Unix timestamp | Time string | `datetime.utcfromtimestamp().strftime("%H:%M")` |
| wind_gust | float (m/s) | string | Round to 1 decimal |
| uvi | int | string | Integer (0-11+) |
| vis | int (meters) | string (km) | `round(vis / 1000, 1)` |
| pressure | int (hPa) | string | As-is |
| hourly | array | array | Filter first 24 items |
| aqi | int (1-5 or 0-500) | string | Convert scale accordingly |

---

## 7. Constraints & Considerations

### Display Constraints
- **No scrolling:** All content in 75% × 80% viewport
- **Max font:** 36px (hero temp only)
- **Regular font:** 12-18px range
- **Min font:** 11px for descriptions

### Data Constraints
- **Forecast days:** 7 days (0-6)
- **Hourly data:** 24 hours (0-23)
- **Update frequency:** 30 seconds (consistent with current)

### Maintenance Notes
- DateTime display must respect system timezone (CEST/CET auto-conversion)
- AQI scale may vary by data provider (WHO/EPA/China AQI)
- UV index: Handle edge cases (0, >11)
- Precipitation: Handle null/0 precipitation values

---

## 8. Success Criteria

- [x] 7-day forecast visible without truncation
- [x] All 24 metrics (sunrise, wind, UV, AQI, sunset, humidity, pressure, visibility) displayed
- [x] 24-hour chart renders correctly with dual axes
- [x] DateTime accurately reflects German CEST timezone
- [x] No scrolling on 1920×1080 and 1024×768 displays
- [x] Font sizes comply with max 36px constraint
- [x] All data extracted from PostgreSQL raw_payload

---

## 9. Files to Modify

1. **Backend:**
   - `backend/main.py` - Extend `/api/weather` query

2. **Frontend:**
   - `frontend/src/App.jsx` - Main component refactor
   - `frontend/src/App.css` - Layout & styling
   - `frontend/package.json` - Add recharts dependency

3. **Documentation:**
   - This file (implementation_weather.md)
