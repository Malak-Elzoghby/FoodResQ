import { useEffect, useState } from 'react'
import {
  Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { AlertTriangle, ArrowDown, Loader2, RotateCcw, Sparkles } from 'lucide-react'
import { api, useApi } from '../api.js'
import { ErrorBox, Loading, PageHeader, fmt, tipStyle } from '../components/ui.jsx'

const FIELDS = [
  ['Type of Food', 'Type of food'], ['Event Type', 'Event type'], ['Preparation Method', 'Preparation method'],
  ['Storage Conditions', 'Storage method'], ['Geographical Location', 'Region'], ['Pricing', 'Price tier'],
  ['Seasonality', 'Season'], ['Purchase History', 'Purchase history'],
]
const DEFAULTS = {
  'Type of Food': 'Meat', 'Event Type': 'Wedding', 'Preparation Method': 'Buffet', 'Storage Conditions': 'Refrigerated',
  'Geographical Location': 'Urban', 'Pricing': 'High', 'Seasonality': 'Summer', 'Purchase History': 'Regular',
  'Number of Guests': 300, 'Quantity of Food': 400,
}
const RISK = {
  Low: 'bg-green-100 text-green-800', Medium: 'bg-amber-100 text-amber-800', High: 'bg-red-100 text-red-800',
}

export default function Predict() {
  const { data: meta, error, loading, reload } = useApi('meta', api.meta)
  const [form, setForm] = useState(DEFAULTS)
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [problems, setProblems] = useState({})
  useEffect(() => { if (res) document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [res])

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  function validate() {
    const p = {}
    for (const k of ['Number of Guests', 'Quantity of Food']) {
      const v = Number(form[k])
      if (!Number.isInteger(v) || v < 1) p[k] = 'Enter a whole number of 1 or more.'
    }
    setProblems(p)
    return !Object.keys(p).length
  }
  async function submit(e) {
    e.preventDefault(); setErr(null)
    if (!validate()) return
    setBusy(true)
    try {
      setRes(await api.predict({ ...form, 'Number of Guests': Number(form['Number of Guests']), 'Quantity of Food': Number(form['Quantity of Food']) }))
    } catch (x) { setErr(x.message); setRes(null) } finally { setBusy(false) }
  }
  const r = res
  return (
    <>
      <PageHeader title="AI waste prediction">
        Enter the event details. FoodResQ runs the trained {meta.model} pipeline and recommends a preparation quantity.
      </PageHeader>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[400px_1fr]">
        <form onSubmit={submit} className="panel h-fit space-y-4 p-6 lg:sticky lg:top-24" noValidate>
          <h2 className="text-xl font-bold">Event details</h2>
          {[['Number of Guests', 'Guest count'], ['Quantity of Food', 'Food quantity (units)']].map(([k, l]) => (
            <div key={k}>
              <label className="label" htmlFor={k}>{l}</label>
              <input id={k} type="number" min="1" step="1" className={`field ${problems[k] ? 'border-red-400' : ''}`}
                value={form[k]} onChange={e => set(k, e.target.value)} aria-invalid={!!problems[k]} />
              <p className="mt-1 text-xs text-slate-500">Dataset range: {meta.ranges[k][0]}–{meta.ranges[k][1]}</p>
              {problems[k] && <p className="mt-1 text-xs font-medium text-red-600">{problems[k]}</p>}
            </div>
          ))}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {FIELDS.map(([k, l]) => (
              <div key={k}>
                <label className="label" htmlFor={k}>{l}</label>
                <select id={k} className="field" value={form[k]} onChange={e => set(k, e.target.value)}>
                  {meta.options[k].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <button className="btn btn-primary flex-1" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {busy ? 'Predicting…' : 'Predict food waste'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => { setForm(DEFAULTS); setRes(null); setErr(null); setProblems({}) }} aria-label="Reset form">
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
          {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        </form>

        <div id="result" className="scroll-mt-24 space-y-6">
          {!r && (
            <div className="panel grid min-h-[360px] place-items-center p-10 text-center">
              <div><Sparkles className="mx-auto h-8 w-8 text-emerald" />
                <h2 className="mt-3 text-xl font-bold">Your prediction will appear here</h2>
                <p className="mt-1 text-slate-600">Fill in the event details and choose “Predict food waste”.</p></div>
            </div>
          )}
          {r && <Result r={r} />}
        </div>
      </div>
    </>
  )
}

function Result({ r }) {
  const cmp = [
    { name: 'Current plan', quantity: r.current_quantity, waste: r.predicted_waste },
    { name: 'Recommended', quantity: r.recommended_quantity, waste: r.recommended_waste },
  ]
  const same = r.quantity_reduction === 0
  return (
    <div className="space-y-6 rise">
      {r.warnings.map(w => (
        <div key={w} className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
          <AlertTriangle className="h-5 w-5 shrink-0" /> {w}
        </div>
      ))}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-5"><div className="text-sm text-slate-500">Predicted food waste</div>
          <div className="font-display text-4xl font-extrabold text-forest">{fmt(r.predicted_waste, 2)}</div><div className="text-xs text-slate-500">units</div></div>
        <div className="panel p-5"><div className="text-sm text-slate-500">Waste rate</div>
          <div className="font-display text-4xl font-extrabold">{fmt(r.waste_rate, 2)}%</div><div className="text-xs text-slate-500">of food prepared</div></div>
        <div className="panel p-5"><div className="text-sm text-slate-500">Waste risk</div>
          <span className={`mt-2 inline-block rounded-full px-4 py-1.5 text-lg font-bold ${RISK[r.risk]}`}>{r.risk}</span>
          <div className="mt-1 text-xs text-slate-500">&lt;10% low · 10–20% medium · 20%+ high</div></div>
        <div className="panel border-emerald bg-mint/50 p-5"><div className="text-sm text-slate-600">Recommended quantity</div>
          <div className="font-display text-4xl font-extrabold text-forest">{fmt(r.recommended_quantity, 0)}</div>
          <div className="text-xs text-slate-600">{same ? 'Your current plan is already the best tested level' : `${fmt(r.quantity_reduction, 0)} fewer than planned`}</div></div>
      </div>

      <section className="panel p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold"><ArrowDown className="h-5 w-5 text-emerald" /> Recommendation</h3>
        <p className="mt-2 leading-relaxed text-slate-700">
          {same
            ? `Among quantities from 85% to 100% of your plan, ${fmt(r.current_quantity, 0)} units already gives the lowest predicted waste.`
            : `Preparing ${fmt(r.recommended_quantity, 0)} units instead of ${fmt(r.current_quantity, 0)} lowers predicted waste from ${fmt(r.predicted_waste, 2)} to ${fmt(r.recommended_waste, 2)} units (${fmt(r.waste_reduction, 2)} less), and the waste rate from ${fmt(r.waste_rate, 2)}% to ${fmt(r.recommended_waste_rate, 2)}%.`}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          The optimiser evaluates quantities from 85% to 100% of the planned amount in steps of 5 and picks the lowest predicted waste. It does not model whether guests would run out of food, so check the result against your guest count ({fmt(r.food_per_guest, 2)} units per guest planned).
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="panel p-5">
          <h3 className="text-lg font-bold">Quantity vs predicted waste</h3>
          <p className="text-sm text-slate-500">Model prediction at each tested quantity</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <ComposedChart data={r.curve} margin={{ left: -10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="quantity" type="number" domain={['dataMin', 'dataMax']} tickFormatter={v => Math.round(v)} fontSize={12} />
                <YAxis domain={['auto', 'auto']} tickFormatter={v => fmt(v, 0)} fontSize={12} />
                <Tooltip contentStyle={tipStyle} formatter={v => fmt(v, 2)} labelFormatter={v => `Quantity ${fmt(v, 0)}`} />
                <Area dataKey="waste" name="Predicted waste" stroke="none" fill="#DCFCE7" />
                <Line dataKey="waste" name="Predicted waste" stroke="#166534" strokeWidth={2.5} dot={{ r: 3 }} />
                <ReferenceLine x={r.current_quantity} stroke="#64748b" strokeDasharray="4 4" label={{ value: 'Current', position: 'insideTopRight', fontSize: 12 }} />
                <ReferenceDot x={r.recommended_quantity} y={r.recommended_waste} r={7} fill="#10B981" stroke="#fff" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel p-5">
          <h3 className="text-lg font-bold">Current vs recommended</h3>
          <p className="text-sm text-slate-500">Predicted waste (units)</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={cmp}><CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="name" tickLine={false} fontSize={12} /><YAxis tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip contentStyle={tipStyle} formatter={(v, n, p) => [fmt(v, 2), `Quantity ${fmt(p.payload.quantity, 0)}`]} />
                <Bar dataKey="waste" radius={[8, 8, 0, 0]} fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  )
}
