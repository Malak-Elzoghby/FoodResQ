import { Link } from 'react-router-dom'
import { api, useApi } from '../api.js'
import { ErrorBox, Loading, PageHeader } from '../components/ui.jsx'

const groups = ['Waste analysis', 'Preparation quantities', 'Storage', 'Reduction tips', 'Patterns']

export default function Insights() {
  const { data, error, loading, reload } = useApi('insights', api.insights)
  if (loading) return <Loading label="Analysing dataset…" />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  return (
    <>
      <PageHeader title="Insights & recommendations">Findings calculated from the project dataset. Numbers update if the dataset changes.</PageHeader>
      <div className="mx-auto max-w-5xl space-y-12 px-5 py-10">
        {groups.map(g => {
          const items = data.cards.filter(c => c.category === g)
          if (!items.length) return null
          return (
            <section key={g}>
              <h2 className="text-2xl font-extrabold text-forest">{g}</h2>
              <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                {items.map(c => (
                  <article key={c.title} className="grid gap-2 py-5 md:grid-cols-[1fr_1.6fr] md:gap-8">
                    <h3 className="text-lg font-bold">{c.title}</h3>
                    <p className="leading-relaxed text-slate-700">{c.body}</p>
                  </article>
                ))}
              </div>
            </section>
          )
        })}
        <section className="rounded-2xl bg-mint p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-forest">Weather matters on the day</h2>
          <p className="mt-1 max-w-2xl text-slate-700">Heat and humidity change how long food stays safe; rain changes who turns up.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/weather" className="btn btn-primary">Check live weather</Link>
            <Link to="/predict" className="btn btn-ghost">Predict waste for an event</Link>
          </div>
        </section>
      </div>
    </>
  )
}
