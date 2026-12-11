import { Link } from 'react-router-dom'
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { ArrowRight, BarChart3, CloudSun, Lightbulb, Scale, SlidersHorizontal, Target } from 'lucide-react'
import { api, useApi } from '../api.js'
import { fmt } from '../components/ui.jsx'

const features = [
  [Target, 'Waste prediction', 'Enter your event details and get the expected food waste from the trained XGBoost model.'],
  [Scale, 'Right-sized quantities', 'The optimiser tests 85–100% of your planned quantity and recommends the level with the lowest predicted waste.'],
  [BarChart3, 'Dashboard on your own data', 'Explore waste by food type, event type, preparation method, storage and location.'],
  [CloudSun, 'Live weather', 'Temperature, humidity, rain and wind from Open-Meteo, with notes on storage and attendance.'],
  [Lightbulb, 'Insights', 'Plain-language findings generated from the dataset, with storage and reduction advice.'],
]
const steps = [
  ['Describe the event', 'Food type, guests, quantity, event type, storage, season, preparation, location and pricing.'],
  ['Model predicts waste', 'The same preprocessing as training runs, then the pipeline predicts the wasted amount.'],
  ['Review the recommendation', 'See the predicted waste rate, risk level and a recommended quantity with the full waste curve.'],
  ['Check conditions', 'Open the weather page before the event to plan storage and attendance.'],
]

export default function Home() {
  const { data } = useApi('dashboard', api.dashboard)
  const prep = data?.by_prep
  const k = data?.kpis
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-mint/60 to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div className="rise">
            <h1 className="text-5xl font-extrabold leading-[1.02] text-forest sm:text-6xl lg:text-7xl">
              Predict Smarter.<br />Waste Less.<br />Save More.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              FoodResQ predicts how much food an event will waste before it happens, then recommends a
              preparation quantity that cuts that waste. Built for restaurants, caterers and event organisers.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/predict" className="btn btn-primary px-7 py-3 text-base">Get Started <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/dashboard" className="btn btn-ghost px-7 py-3 text-base">View dashboard</Link>
            </div>
          </div>

          <div className="panel rise p-6" style={{ animationDelay: '.15s' }}>
            <h2 className="text-lg font-bold">Average waste by preparation method</h2>
            <p className="text-sm text-slate-500">From the project dataset{k ? ` (${k.records.toLocaleString()} events)` : ''}</p>
            <div className="mt-4 h-56">
              {prep ? (
                <ResponsiveContainer>
                  <BarChart data={prep} layout="vertical" margin={{ right: 40 }}>
                    <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} />
                    <Bar dataKey="avg_waste" radius={8} isAnimationActive>
                      {prep.map((_, i) => <Cell key={i} fill={['#166534', '#10B981', '#86efac'][i]} />)}
                      <LabelList dataKey="avg_waste" position="right" formatter={v => fmt(v)} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="h-full animate-pulse rounded-xl bg-mist" />}
            </div>
            <p className="mt-2 text-xs text-slate-500">Units of food wasted per event, on average.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-6">
        <dl className="grid grid-cols-2 gap-6 border-y border-slate-200 py-8 md:grid-cols-4">
          {[
            [k && k.records.toLocaleString(), 'events in the dataset'],
            [k && `${fmt(k.avg_rate)}%`, 'of food wasted on average'],
            [data && `${fmt(data.model.r2, 2)}`, `model R² on held-out test data`],
            [data && fmt(data.model.mae, 2), 'mean absolute error (units)'],
          ].map(([v, l], i) => (
            <div key={i}>
              <dt className="font-display text-4xl font-extrabold text-forest">{v ?? '—'}</dt>
              <dd className="mt-1 text-sm text-slate-600">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-20">
        <h2 className="max-w-2xl text-3xl font-extrabold sm:text-4xl">Everything you need to plan food for an event</h2>
        <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {features.map(([Icon, t, d]) => (
            <div key={t} className="flex gap-4 border-t border-slate-200 pt-6">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mint text-forest"><Icon className="h-5 w-5" /></span>
              <div><h3 className="text-lg font-bold">{t}</h3><p className="mt-1 text-slate-600">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-5">
        <div className="rounded-3xl bg-forest px-6 py-14 text-white sm:px-12">
          <h2 className="text-3xl font-extrabold sm:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {steps.map(([t, d], i) => (
              <li key={t}>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald font-display text-lg font-extrabold">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold">{t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-green-100">{d}</p>
              </li>
            ))}
          </ol>
          <Link to="/predict" className="btn mt-10 bg-white text-forest hover:bg-mint"><SlidersHorizontal className="h-4 w-4" /> Try a prediction</Link>
        </div>
      </section>
    </>
  )
}
