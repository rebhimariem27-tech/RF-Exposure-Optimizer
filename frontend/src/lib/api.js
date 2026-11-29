import { tr } from './i18n'
const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

function explain(detail) {
  if (!detail) return null
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map(d => `${(d.loc || []).slice(1).join(' › ') || tr('requête')} : ${d.msg}`).join(' — ')
  }
  return JSON.stringify(detail)
}

async function request(path, options) {
  let response
  try {
    response = await fetch(`${BASE}${path}`, options)
  } catch {
    throw new ApiError(tr('Le serveur ne répond pas ({base}). Vérifiez que l’API est lancée : uvicorn app.main:app --reload', { base: BASE }), 0)
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new ApiError(explain(data.detail) || tr('Erreur HTTP {s}', { s: response.status }), response.status)
  return data
}

const post = (path, payload) => request(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
})

export const getHealth = () => request('/api/health')
export const runSimulation = (payload) => post('/api/simulation/run', payload)
export const runOptimization = (payload) => post('/api/optimization/run', payload)
export const analyzeAntenna = (payload) => post('/antenna/analyze', payload)
export const API_BASE_URL = BASE
