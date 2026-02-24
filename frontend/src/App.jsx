import { useState, useEffect } from 'react'
import axios from 'axios'
import { Cloud, Thermometer, Droplets, Wind, AlertCircle } from 'lucide-react'

// Fetch the IP from your .env file
const API_URL = '/api'

function App() {
  const [weather, setWeather] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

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

  // Poll every 30 seconds - standard for real-time dashboards
  useEffect(() => {
    fetchWeather()
    const interval = setInterval(fetchWeather, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) return <div className="h-screen bg-slate-900 flex items-center justify-center text-white">Loading Weather Data...</div>

  return (
    <div className="h-screen bg-slate-950 text-slate-100 p-8 font-sans overflow-hidden">
      <header className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Home Dashboard</h1>
          <p className="text-slate-400 uppercase tracking-widest text-sm">ProDesk Node-01</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-mono">{new Date().toLocaleTimeString()}</p>
        </div>
      </header>

      {error && (
        <div className="bg-red-900/50 border border-red-500 p-4 rounded-lg flex items-center gap-3 mb-6">
          <AlertCircle className="text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Weather Card */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
          <div className="flex justify-between items-start mb-4">
            <Thermometer className="text-orange-400" size={32} />
            <span className="text-slate-500 text-xs font-bold uppercase">Outside</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-black">{weather?.temp_c?.toFixed(1) || '--'}</span>
            <span className="text-2xl text-slate-400">°C</span>
          </div>
          <p className="text-slate-400 mt-2 capitalize">{weather?.weather_desc || 'No data'}</p>
        </div>

        {/* Humidity Card */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
          <div className="flex justify-between items-start mb-4">
            <Droplets className="text-blue-400" size={32} />
            <span className="text-slate-500 text-xs font-bold uppercase">Humidity</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-black">{weather?.humidity || '--'}</span>
            <span className="text-2xl text-slate-400">%</span>
          </div>
        </div>
      </main>
    </div>
  )
}

export default App