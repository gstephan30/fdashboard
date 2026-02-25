import { useState, useEffect } from 'react'
import axios from 'axios'
import { Cloud, AlertCircle, Sunrise, Sunset, Wind, Sun, Droplets, Gauge, Eye } from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts'

const API_URL = '/api'

// DateTime Header Component
function DateTimeHeader() {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const formatDateTime = (date) => {
    const dayNames = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.']
    const monthNames = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
    
    const day = dayNames[date.getDay()]
    const date_num = date.getDate()
    const month = monthNames[date.getMonth()]
    const year = date.getFullYear()
    const time = date.toLocaleTimeString('de-DE')
    
    return `${day}, ${date_num}. ${month} ${year} / ${time} CET`
  }

  return (
    <div className="text-right text-sm font-mono text-slate-400 mb-2">
      {formatDateTime(now)}
    </div>
  )
}

// 7-Day Forecast Cards Component
function SevenDayCards({ forecast }) {
  const dayLabels = ['Heute', 'Morgen', '+2', '+3', '+4', '+5', '+6']
  
  if (!forecast || forecast.length === 0) {
    return <div className="text-slate-500">No forecast data</div>
  }

  return (
    <div className="grid grid-cols-7 gap-2 mb-4 h-24">
      {forecast.map((day, idx) => (
        <div key={idx} className="bg-slate-800 border border-slate-700 p-2 rounded-lg flex flex-col justify-between text-center text-xs overflow-hidden">
          <p className="font-bold text-slate-400">{dayLabels[idx]}</p>
          <div className="flex justify-between gap-1">
            <span className="text-orange-400 font-bold">{day.temp_max?.toFixed(0)}°</span>
            <span className="text-slate-500">{day.temp_min?.toFixed(0)}°</span>
          </div>
          <p className="text-slate-500 text-10px truncate">{day.description || '—'}</p>
        </div>
      ))}
    </div>
  )
}

// Metrics Grid Component
function MetricsGrid({ weather }) {
  const formatTime = (timestamp) => {
    if (!timestamp) return '—'
    const date = new Date(timestamp * 1000)
    return date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  }

  const getAQILabel = (aqi) => {
    const labels = ['—', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor']
    return labels[aqi] || `${aqi}`
  }

  return (
    <div className="grid grid-cols-2 gap-4 flex-1">
      {/* Left Column - Sun & Sky */}
      <div className="space-y-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Sunrise size={16} className="text-orange-400" />
          <span>{formatTime(weather?.sunrise_ts)}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Wind size={16} className="text-cyan-400" />
          <span>{weather?.wind_speed?.toFixed(1)} m/s (gust {weather?.wind_gust?.toFixed(1)})</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Sun size={16} className="text-yellow-400" />
          <span>UV {weather?.uvi?.toFixed(1)}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Cloud size={16} className="text-slate-400" />
          <span>AQI {getAQILabel(weather?.aqi)}</span>
        </div>
      </div>

      {/* Middle Column - Atmospheric */}
      <div className="space-y-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Sunset size={16} className="text-orange-600" />
          <span>{formatTime(weather?.sunset_ts)}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Droplets size={16} className="text-blue-400" />
          <span>{weather?.humidity}% humidity</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Gauge size={16} className="text-indigo-400" />
          <span>{weather?.pressure} hPa</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <Eye size={16} className="text-violet-400" />
          <span>{weather?.visibility?.toFixed(1)} km</span>
        </div>
      </div>
    </div>
  )
}

// 24-Hour Chart Component
function HourlyChart({ hourlyData }) {
  if (!hourlyData || hourlyData.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-slate-500">No hourly data</div>
  }

  // Prepare chart data
  const chartData = hourlyData.slice(0, 24).map((hour) => ({
    time: new Date(hour.dt * 1000).getHours() + 'h',
    temp: hour.temp,
    precip: hour.precipitation_prob,
  }))

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis 
          dataKey="time" 
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          interval={2}
        />
        <YAxis 
          yAxisId="left"
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          label={{ value: '°C', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
        />
        <YAxis 
          yAxisId="right" 
          orientation="right"
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          label={{ value: '%', angle: 90, position: 'insideRight', style: { fontSize: 11 } }}
        />
        <Tooltip 
          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '6px', fontSize: '12px' }}
          cursor={{ stroke: '#64748b' }}
        />
        <Line 
          yAxisId="left"
          type="monotone" 
          dataKey="temp" 
          stroke="#ef4444" 
          dot={false}
          strokeWidth={2}
          name="Temperature"
        />
        <Bar 
          yAxisId="right"
          dataKey="precip" 
          fill="#3b82f6" 
          opacity={0.6}
          name="Precipitation %"
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

// Main App Component
function App() {
  const [weather, setWeather] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const response = await axios.get(`${API_URL}/weather`)
        setWeather(response.data)
        setError(null)
      } catch (err) {
        setError('Cannot connect to ProDesk API')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchWeather()
    const interval = setInterval(fetchWeather, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center text-slate-400">
          <div className="animate-spin mb-4 text-2xl">⟳</div>
          <p>Loading Weather Data...</p>
        </div>
      </div>
    )
  }

  const forecast = Array.isArray(weather?.forecast_7day) ? weather.forecast_7day : []
  const hourly = Array.isArray(weather?.hourly_24h) ? weather.hourly_24h : []

  return (
    <div className="h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="bg-slate-900/50 border-b border-slate-800 px-6 py-3">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold">Weather Dashboard</h1>
            <p className="text-slate-500 text-xs">ProDesk v2.0</p>
          </div>
          <DateTimeHeader />
        </div>
      </header>

      {error && (
        <div className="bg-red-900/50 border-b border-red-500 px-6 py-2 flex items-center gap-2 text-sm">
          <AlertCircle size={16} className="text-red-500" />
          {error}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex gap-4 p-4 overflow-hidden">
        {/* Left Column (75%) - Weather Box */}
        <div className="flex-1 bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex flex-col overflow-hidden">
          <DateTimeHeader />
          
          {/* 7-Day Cards */}
          <SevenDayCards forecast={forecast} />

          {/* Metrics & Chart Grid */}
          <div className="flex-1 grid grid-cols-3 gap-4 min-h-0">
            {/* Left Metrics Column (15%) */}
            <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-3 overflow-y-auto">
              <p className="text-xs font-bold text-slate-400 mb-2 uppercase">Sun & Sky</p>
              <MetricsGrid weather={weather} />
            </div>

            {/* 24-Hour Chart (70%) */}
            <div className="col-span-2 bg-slate-900/50 border border-slate-700 rounded-lg p-3 min-h-0">
              <p className="text-xs font-bold text-slate-400 mb-2 uppercase">24-Hour Forecast</p>
              <HourlyChart hourlyData={hourly} />
            </div>
          </div>

          {/* Bottom Service Row */}
          <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-3 mt-4 text-xs text-slate-500">
            🔌 Reserved: Shelly IoT Gauges (Power, Relays, Temperature)
          </div>
        </div>

        {/* Right Column (25%) - Sidebar */}
        <div className="w-1/4 flex flex-col gap-4 min-h-0">
          {/* Google Calendar */}
          <div className="flex-1 bg-slate-800/80 border border-slate-700 rounded-xl p-4 overflow-auto">
            <p className="text-xs font-bold text-slate-400 uppercase mb-2">📅 Calendar</p>
            <div className="text-slate-500 text-xs text-center py-8">Google Calendar<br/>Coming Soon</div>
          </div>

          {/* Google Tasks */}
          <div className="flex-1 bg-slate-800/80 border border-slate-700 rounded-xl p-4 overflow-auto">
            <p className="text-xs font-bold text-slate-400 uppercase mb-2">✓ Tasks</p>
            <div className="text-slate-500 text-xs text-center py-8">Google Tasks<br/>Coming Soon</div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default App