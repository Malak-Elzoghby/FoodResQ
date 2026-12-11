import { useCallback, useEffect, useState } from 'react'

async function request(path, options) {
  let res
  try { res = await fetch(path, options) }
  catch { throw new Error('Cannot reach the FoodResQ API. Make sure the backend is running on port 8000.') }
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const d = body?.detail
    const msg = Array.isArray(d)
      ? d.map(e => `${e.loc?.slice(-1)[0]}: ${e.msg}`).join('; ')
      : d || `Request failed (${res.status})`
    throw new Error(msg)
  }
  return body
}

export const api = {
  meta: () => request('/api/meta'),
  dashboard: () => request('/api/dashboard'),
  insights: () => request('/api/insights'),
  predict: payload => request('/api/predict', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  }),
}

const cache = {}
export function useApi(key, fn) {
  const [state, setState] = useState({ data: cache[key] || null, error: null, loading: !cache[key] })
  const load = useCallback(() => {
    setState(s => ({ ...s, loading: true, error: null }))
    fn().then(data => { cache[key] = data; setState({ data, error: null, loading: false }) })
        .catch(error => setState({ data: null, error: error.message, loading: false }))
  }, [key])
  useEffect(() => { if (!cache[key]) load() }, [load])
  return { ...state, reload: load }
}
