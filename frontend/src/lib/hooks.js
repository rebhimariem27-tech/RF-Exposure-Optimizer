import { useCallback, useEffect, useRef, useState } from 'react'

// État persistant dans localStorage (silencieux si indisponible).
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(`rfo:${key}`)
      if (!raw) return initial
      const parsed = JSON.parse(raw)
      return initial && typeof initial === 'object' && !Array.isArray(initial) ? { ...initial, ...parsed } : parsed
    } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(`rfo:${key}`, JSON.stringify(value)) } catch { /* quota */ }
  }, [key, value])
  return [value, setValue]
}

export function useRuns() {
  const [runs, setRuns] = usePersistentState('runs', [])
  const add = useCallback((run) => {
    const entry = { id: crypto.randomUUID?.() || String(Date.now()), at: new Date().toISOString(), ...run }
    setRuns(old => [entry, ...old].slice(0, 30))
    return entry
  }, [setRuns])
  const clear = useCallback(() => setRuns([]), [setRuns])
  return { runs, add, clear }
}

export function useHashRoute(defaultRoute) {
  const read = () => window.location.hash.replace(/^#\/?/, '') || defaultRoute
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = useCallback((r) => { window.location.hash = `/${r}`; window.scrollTo({ top: 0 }) }, [])
  return [route, go]
}

export function useApiHealth(getHealth) {
  const [state, setState] = useState('checking')
  useEffect(() => {
    let alive = true
    const check = () => getHealth().then(() => alive && setState('up')).catch(() => alive && setState('down'))
    check()
    const t = setInterval(check, 15000)
    return () => { alive = false; clearInterval(t) }
  }, [getHealth])
  return state
}

export function useMeasure() {
  const ref = useRef(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const apply = useCallback((t) => {
    document.documentElement.dataset.theme = t
    try { localStorage.setItem('rfo:theme', t) } catch { /* ignore */ }
    setTheme(t)
  }, [])
  const toggle = useCallback(() => apply(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'), [apply])
  return [theme, toggle]
}
