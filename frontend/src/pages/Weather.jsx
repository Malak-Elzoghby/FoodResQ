import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CloudRain, Droplets, LocateFixed, Search, Thermometer, Wind } from 'lucide-react'
import { ErrorBox, Loading, PageHeader, tipStyle } from '../components/ui.jsx'

const DEFAULT = { name: 'Dehradun, India', latitude: 30.3165, longitude: 78.0322 }

async function getWeather({ latitude, longitude }) {
  const u = new URL('https://api.open-meteo.com/v1/forecast')
  u.search = new URLSearchParams({
    latitude, longitude, timezone: 'auto', forecast_days: 2,
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability',
  })
  const r = await fetch(u)
  if (!r.ok) throw new Error('Open-Meteo did not return weather data. Please try again.')
  return r.json()
}
async function geocode(q) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5`)
  if (!r.ok) throw new Error('City search failed.')
  return (await r.json()).results || []
}

function insights({ temperature_2m: t, relative_humidity_2m: h, precipitation: p, wind_speed_10m: w }) {
  const out = []
  if (t >= 30) out.push(['Storage', 'High temperature. Keep perishables refrigerated or on ice, and limit how long buffet food sits out (about 2 hours at room temperature, 1 hour above 32 °C).'])
  else if (t <= 10) out.push(['Storage', 'Cool conditions lower spoilage risk. Hot dishes will cool quickly, so keep serving temperatures up.'])
  else out.push(['Storage', 'Moderate temperature. Standard food-safety handling is enough.'])
  if (h >= 80) out.push(['Humidity', 'High humidity speeds up mould and staling in baked goods and dry items. Store them sealed and use them first.'])
  else if (h <= 30) out.push(['Humidity', 'Dry air. Cover fruit, vegetables and baked goods so they do not dry out.'])
  if (p > 0) out.push(['Attendance', 'Rain is falling. Outdoor events often see late arrivals or no-shows, so avoid preparing the full quantity at once. Stage food in waves.'])
  else out.push(['Attendance', 'No rain right now, so weather is unlikely to cut attendance. Plan for the headcount you confirmed.'])
  if (w >= 30) out.push(['Wind', 'Strong wind. Secure outdoor food stations, covers and lightweight serving items.'])
  return out
}

export default function Weather() {
  const [loc, setLoc] = useState(DEFAULT)
  const [wx, setWx] = useState(null)
  const [err, setErr] = useState(null)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState([])
  const [searching, setSearching] = useState(false)

  const load = l => { setLoading(true); setErr(null); getWeather(l).then(setWx).catch(e => setErr(e.message?.startsWith('Open-Meteo') ? e.message : 'Could not reach Open-Meteo. Check your internet connection.')).finally(() => setLoading(false)) }
  useEffect(() => { load(loc) }, [loc])

  async function search(e) {
    e.preventDefault(); if (!q.trim()) return
    setSearching(true); setErr(null)
    try { const r = await geocode(q.trim()); setHits(r); if (!r.length) setErr('No matching place found.') }
    catch (x) { setErr(x.message) } finally { setSearching(false) }
  }
  const locate = () => {
    if (!navigator.geolocation) return setErr('Geolocation is not supported by this browser.')
    navigator.geolocation.getCurrentPosition(
      p => setLoc({ name: 'Your location', latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => setErr('Location permission was denied. Search for a city instead.'))
  }

  const c = wx?.current
  const hourly = wx && wx.hourly.time.slice(0, 24).map((t, i) => ({
    hour: t.slice(11, 16), temp: wx.hourly.temperature_2m[i], rain: wx.hourly.precipitation_probability[i],
  }))
  const tiles = c && [
    [Thermometer, 'Temperature', `${c.temperature_2m} °C`], [Droplets, 'Humidity', `${c.relative_humidity_2m} %`],
    [CloudRain, 'Precipitation', `${c.precipitation} mm`], [Wind, 'Wind speed', `${c.wind_speed_10m} km/h`],
  ]
  return (
    <>
      <PageHeader title="Live weather intelligence">Current conditions from Open-Meteo and what they mean for food storage and attendance.</PageHeader>
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">
        <div className="panel flex flex-col gap-4 p-5 md:flex-row md:items-end md:justify-between">
          <form onSubmit={search} className="flex flex-1 gap-2">
            <div className="flex-1">
              <label className="label" htmlFor="city">Event location</label>
              <input id="city" className="field" placeholder="Search a city, e.g. Cairo" value={q} onChange={e => setQ(e.target.value)} />
            </div>
            <button className="btn btn-primary self-end" disabled={searching}><Search className="h-4 w-4" /> Search</button>
          </form>
          <button onClick={locate} className="btn btn-ghost"><LocateFixed className="h-4 w-4" /> Use my location</button>
        </div>
        {hits.length > 0 && (
          <ul className="panel divide-y divide-slate-100 overflow-hidden">
            {hits.map(h => (
              <li key={h.id}><button className="w-full px-5 py-3 text-left text-sm hover:bg-mint/50"
                onClick={() => { setLoc({ name: [h.name, h.admin1, h.country].filter(Boolean).join(', '), latitude: h.latitude, longitude: h.longitude }); setHits([]); setQ('') }}>
                <b>{h.name}</b> <span className="text-slate-500">{[h.admin1, h.country].filter(Boolean).join(', ')}</span></button></li>
            ))}
          </ul>
        )}
        {err && !loading && !wx && <ErrorBox message={err} onRetry={() => load(loc)} />}
        {err && wx && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        {loading && !wx && <Loading label="Fetching live weather…" />}
        {wx && (
          <>
            <h2 className="text-2xl font-extrabold">{loc.name}</h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {tiles.map(([Icon, l, v]) => (
                <div key={l} className="panel p-5">
                  <Icon className="h-5 w-5 text-emerald" />
                  <div className="mt-3 font-display text-3xl font-extrabold">{v}</div>
                  <div className="text-sm text-slate-500">{l}</div>
                </div>
              ))}
            </div>
            <section className="panel border-emerald/40 bg-mint/40 p-6">
              <h3 className="text-lg font-bold text-forest">Weather insight</h3>
              <ul className="mt-3 grid gap-4 md:grid-cols-2">
                {insights(c).map(([t, b]) => <li key={t}><b className="text-forest">{t}.</b> <span className="text-slate-700">{b}</span></li>)}
              </ul>
            </section>
            <section className="panel p-5">
              <h3 className="text-lg font-bold">Next 24 hours</h3>
              <p className="text-sm text-slate-500">Temperature (°C) and chance of rain (%), local time</p>
              <div className="mt-4 h-64">
                <ResponsiveContainer>
                  <LineChart data={hourly} margin={{ left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="hour" interval={3} fontSize={12} /><YAxis fontSize={12} />
                    <Tooltip contentStyle={tipStyle} />
                    <Line dataKey="temp" name="Temp °C" stroke="#166534" strokeWidth={2.5} dot={false} />
                    <Line dataKey="rain" name="Rain chance %" stroke="#10B981" strokeDasharray="5 4" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        )}
      </div>
    </>
  )
}
