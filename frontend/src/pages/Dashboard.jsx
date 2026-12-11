import { useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts'
import { Activity, BrainCircuit, Gauge, Percent, Trash2, Users } from 'lucide-react'
import { api, useApi } from '../api.js'
import { ErrorBox, GREENS, Kpi, Loading, PageHeader, fmt, tipStyle } from '../components/ui.jsx'

function Chart({ title, subtitle, children, className = '' }) {
  return (
    <section className={`panel p-5 ${className}`}>
      <h3 className="text-lg font-bold">{title}</h3>
      {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-4 h-72">{children}</div>
    </section>
  )
}

function GroupBar({ rows, metric }) {
  const key = metric === 'rate' ? 'avg_rate' : 'avg_waste'
  return (
    <ResponsiveContainer>
      <BarChart data={rows} margin={{ left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="name" tickLine={false} fontSize={12} /><YAxis tickLine={false} axisLine={false} fontSize={12} />
        <Tooltip contentStyle={tipStyle} formatter={(v, _n, p) => [fmt(v, 2) + (metric === 'rate' ? '%' : ' units'), `${p.payload.records} events`]} />
        <Bar dataKey={key} radius={[8, 8, 0, 0]}>{rows.map((_, i) => <Cell key={i} fill={GREENS[i % GREENS.length]} />)}</Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

const EVENT_COLORS = { Wedding: '#166534', Corporate: '#10B981', 'Social Gathering': '#86efac', Birthday: '#f59e0b' }

export default function Dashboard() {
  const { data: d, error, loading, reload } = useApi('dashboard', api.dashboard)
  const [metric, setMetric] = useState('waste')
  if (loading) return <Loading label="Loading dashboard…" />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  const k = d.kpis
  const groups = [
    ['Food type', d.by_food], ['Event type', d.by_event], ['Preparation method', d.by_prep],
    ['Storage conditions', d.by_storage], ['Geographical location', d.by_location], ['Pricing', d.by_pricing],
  ]
  const events = [...new Set(d.scatter.map(s => s.event))]
  return (
    <>
      <PageHeader title="Analytics dashboard">
        Computed from the project dataset ({k.records.toLocaleString()} records). Waste is measured in the dataset's food units.
      </PageHeader>
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Kpi icon={Activity} label="Total records" value={k.records.toLocaleString()} hint={`${k.duplicates} duplicate rows (removed before training)`} />
          <Kpi icon={Trash2} label="Average waste (actual)" value={fmt(k.avg_waste_actual)} hint={`Median ${fmt(k.median_waste, 1)} · range ${k.min_waste}–${k.max_waste}`} />
          <Kpi icon={BrainCircuit} label="Average waste (model-predicted)" value={fmt(k.avg_waste_predicted)} hint="Model run over every dataset row (includes training rows)" />
          <Kpi icon={Users} label="Average guest count" value={fmt(k.avg_guests, 0)} hint={`Average food quantity ${fmt(k.avg_quantity, 0)}`} />
          <Kpi icon={Percent} label="Average waste rate" value={`${fmt(k.avg_rate)}%`} hint="Waste ÷ quantity of food" />
          <Kpi icon={Gauge} label="Total waste recorded" value={fmt(k.total_waste, 0)} hint={`of ${fmt(k.total_quantity, 0)} units prepared`} />
        </div>

        <div className="flex items-center justify-between gap-3 pt-4">
          <h2 className="text-2xl font-extrabold">Waste patterns</h2>
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 text-sm font-semibold" role="group" aria-label="Metric">
            {[['waste', 'Avg waste (units)'], ['rate', 'Waste rate (%)']].map(([v, l]) => (
              <button key={v} onClick={() => setMetric(v)} aria-pressed={metric === v}
                className={`rounded-lg px-3 py-1.5 transition ${metric === v ? 'bg-forest text-white' : 'text-slate-600 hover:text-forest'}`}>{l}</button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {groups.map(([t, rows]) => (
            <Chart key={t} title={`By ${t.toLowerCase()}`}
              subtitle={t === 'Geographical location' ? 'The dataset records location type (urban, suburban, rural), not coordinates.' : undefined}>
              <GroupBar rows={rows} metric={metric} />
            </Chart>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Chart title="Guest count vs food waste" subtitle="Random sample of up to 600 events, coloured by event type">
            <ResponsiveContainer>
              <ScatterChart margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" dataKey="guests" name="Guests" domain={['dataMin - 10', 'dataMax + 10']} fontSize={12} />
                <YAxis type="number" dataKey="waste" name="Waste" fontSize={12} />
                <ZAxis range={[40, 40]} /><Tooltip contentStyle={tipStyle} cursor={{ strokeDasharray: '3 3' }} /><Legend />
                {events.map(e => <Scatter key={e} name={e} data={d.scatter.filter(s => s.event === e)} fill={EVENT_COLORS[e] || '#64748b'} fillOpacity={.7} />)}
              </ScatterChart>
            </ResponsiveContainer>
          </Chart>
          <Chart title="Distribution of waste per event" subtitle="Number of events in each waste range">
            <ResponsiveContainer>
              <BarChart data={d.histogram} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="range" fontSize={11} tickLine={false} /><YAxis tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip contentStyle={tipStyle} /><Bar dataKey="count" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Chart>
        </div>

        <section className="panel p-6">
          <h3 className="text-lg font-bold">Model performance</h3>
          <p className="text-sm text-slate-500">{d.model.name} pipeline, evaluated on a 20% hold-out set ({d.model.test_rows} events) with random_state=42.</p>
          <dl className="mt-5 grid gap-6 sm:grid-cols-3">
            {[['MAE', 'mae', 2], ['RMSE', 'rmse', 2], ['R²', 'r2', 3]].map(([l, key, dp]) => (
              <div key={l}>
                <dt className="text-sm text-slate-500">{l}</dt>
                <dd className="font-display text-3xl font-extrabold text-forest">{fmt(d.model[key], dp)}</dd>
                <dd className="text-xs text-slate-500">Notebook output: {fmt(d.model.notebook_reported[key], 3)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  )
}
