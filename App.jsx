import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Logo } from './components/ui.jsx'
import Home from './pages/Home.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Predict from './pages/Predict.jsx'
import Weather from './pages/Weather.jsx'
import Insights from './pages/Insights.jsx'

const links = [
  ['/', 'Home'], ['/dashboard', 'Dashboard'], ['/predict', 'Predict'],
  ['/weather', 'Weather'], ['/insights', 'Insights'],
]

function Nav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])
  const cls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-mint text-forest' : 'text-slate-600 hover:text-forest'}`
  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link to="/" aria-label="FoodResQ home"><Logo /></Link>
        <div className="hidden items-center gap-1 md:flex">
          {links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{l}</NavLink>)}
          <Link to="/predict" className="btn btn-primary ml-3">Get Started</Link>
        </div>
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="flex flex-col gap-1 border-t border-slate-200 bg-white px-5 py-3 md:hidden">
          {links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{l}</NavLink>)}
          <Link to="/predict" className="btn btn-primary mt-2">Get Started</Link>
        </div>
      )}
    </nav>
  )
}

function Footer() {
  return (
    <footer className="mt-24 bg-forest-700 text-green-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <span className="font-display text-2xl font-extrabold text-white">FoodResQ</span>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-green-200">
            Smart food waste intelligence for restaurants, caterers and event organisers. Predict waste before the
            event, then prepare what you actually need.
          </p>
        </div>
        <div>
          <h4 className="font-bold text-white">Platform</h4>
          <ul className="mt-3 space-y-2 text-sm">
            {links.slice(1).map(([to, l]) => <li key={to}><Link className="hover:text-white" to={to}>{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-white">Built with</h4>
          <ul className="mt-3 space-y-2 text-sm text-green-200">
            <li>XGBoost + scikit-learn pipeline</li><li>FastAPI backend</li>
            <li>React, Tailwind CSS, Recharts</li><li>Open-Meteo weather API</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-green-300">
        © {new Date().getFullYear()} FoodResQ – Smart Food Waste Intelligence
      </div>
    </footer>
  )
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/predict" element={<Predict />} />
          <Route path="/weather" element={<Weather />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="*" element={
            <div className="py-32 text-center">
              <h1 className="text-4xl font-extrabold text-forest">Page not found</h1>
              <Link to="/" className="btn btn-primary mt-6">Back to home</Link>
            </div>} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
