import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv
from datetime import datetime

load_dotenv() # This loads your .env file

app = FastAPI(title="ProDesk Dashboard API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allows the Pi to talk to the ProDesk
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST"),
        database=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASS"),
        port=os.getenv("DB_PORT")
    )

@app.get("/health")
def health_check():
    """Health check endpoint for monitoring"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "2.0"
    }

@app.get("/api/weather")
def get_weather():
    """
    Comprehensive weather dashboard endpoint.
    Extracts from raw_payload (JSONB):
    - Current conditions (temp, desc, wind, sunrise/sunset, UV, pressure, visibility)
    - 7-day forecast (min/max temps, description)
    - 24-hour hourly data (temp, precipitation)
    - Air quality metrics (pm2_5, no2, o3, co, aqi)
    """
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        
        query = """
        SELECT 
            w.dt,
            w.temp_c,
            w.weather_desc,
            w.humidity,
            w.wind_speed,
            ROUND(w.temp_c::numeric, 1) as temp_rounded,
            
            -- Current Conditions Extended
            COALESCE((w.raw_payload -> 'current' ->> 'sunrise')::bigint, 0) as sunrise_ts,
            COALESCE((w.raw_payload -> 'current' ->> 'sunset')::bigint, 0) as sunset_ts,
            COALESCE((w.raw_payload -> 'current' ->> 'wind_gust')::numeric, 0) as wind_gust,
            COALESCE((w.raw_payload -> 'current' ->> 'uvi')::numeric, 0) as uvi,
            COALESCE((w.raw_payload -> 'current' ->> 'visibility')::numeric, 0) as visibility,
            COALESCE((w.raw_payload -> 'current' ->> 'pressure')::numeric, 0) as pressure,
            
            -- Air Quality Index
            COALESCE((w.raw_payload -> 'air_quality' ->> 'aqi')::int, 0) as aqi,
            COALESCE((w.raw_payload -> 'air_quality' ->> 'pm2_5')::numeric, 0) as pm2_5,
            COALESCE((w.raw_payload -> 'air_quality' ->> 'no2')::numeric, 0) as no2,
            COALESCE((w.raw_payload -> 'air_quality' ->> 'o3')::numeric, 0) as o3,
            COALESCE((w.raw_payload -> 'air_quality' ->> 'co')::numeric, 0) as co,
            
            -- 7-Day Forecast Array
            json_build_array(
                json_build_object(
                    'day', 0,
                    'temp_min', (w.raw_payload -> 'daily' -> 0 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 0 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 0 -> 'weather' -> 0 ->> 'main')
                ),
                json_build_object(
                    'day', 1,
                    'temp_min', (w.raw_payload -> 'daily' -> 1 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 1 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 1 -> 'weather' -> 0 ->> 'main')
                ),
                json_build_object(
                    'day', 2,
                    'temp_min', (w.raw_payload -> 'daily' -> 2 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 2 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 2 -> 'weather' -> 0 ->> 'main')
                ),
                json_build_object(
                    'day', 3,
                    'temp_min', (w.raw_payload -> 'daily' -> 3 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 3 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 3 -> 'weather' -> 0 ->> 'main')
                ),
                json_build_object(
                    'day', 4,
                    'temp_min', (w.raw_payload -> 'daily' -> 4 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 4 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 4 -> 'weather' -> 0 ->> 'main')
                ),
                json_build_object(
                    'day', 5,
                    'temp_min', (w.raw_payload -> 'daily' -> 5 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 5 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 5 -> 'weather' -> 0 ->> 'main')
                ),
                json_build_object(
                    'day', 6,
                    'temp_min', (w.raw_payload -> 'daily' -> 6 -> 'temp' ->> 'min')::numeric,
                    'temp_max', (w.raw_payload -> 'daily' -> 6 -> 'temp' ->> 'max')::numeric,
                    'description', (w.raw_payload -> 'daily' -> 6 -> 'weather' -> 0 ->> 'main')
                )
            ) as forecast_7day,
            
            -- 24-Hour Hourly Data Array
            (
                SELECT json_agg(
                    json_build_object(
                        'dt', (h ->> 'dt')::bigint,
                        'temp', (h ->> 'temp')::numeric,
                        'precipitation_prob', COALESCE((h ->> 'pop')::numeric, 0),
                        'rain', COALESCE((h ->> 'rain')::numeric, 0)
                    )
                )
                FROM jsonb_array_elements(w.raw_payload -> 'hourly') WITH ORDINALITY AS t(h) 
                WHERE t.ordinality <= 24
            ) as hourly_24h,
            
            -- Convert time to CEST/CET
            w.dt AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Berlin' as local_time
        FROM workflows.weather_onecall w
        ORDER BY w.dt DESC
        LIMIT 1;
        """
        
        cur.execute(query)
        result = cur.fetchone()
        cur.close()
        conn.close()
        
        if result:
            # Round numeric values
            result['temp_c'] = round(result['temp_c'], 1) if result['temp_c'] else 0
            result['wind_speed'] = round(result['wind_speed'], 1) if result['wind_speed'] else 0
            result['wind_gust'] = round(result['wind_gust'], 1) if result['wind_gust'] else 0
            result['uvi'] = round(result['uvi'], 1) if result['uvi'] else 0
            result['visibility'] = round(result['visibility'] / 1000, 1) if result['visibility'] else 0  # Convert to km
            result['pm2_5'] = round(result['pm2_5'], 2) if result['pm2_5'] else 0
            result['no2'] = round(result['no2'], 2) if result['no2'] else 0
            result['o3'] = round(result['o3'], 2) if result['o3'] else 0
            result['co'] = round(result['co'], 2) if result['co'] else 0
        
        return result or {"error": "No weather data available"}
    except Exception as e:
        return {"error": str(e), "details": str(type(e).__name__)}