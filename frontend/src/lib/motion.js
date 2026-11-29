import { useEffect, useRef, useState } from 'react'

export function usePrefersReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(m.matches)
    m.addEventListener('change', on); return () => m.removeEventListener('change', on)
  }, [])
  return r
}

// Interpole doucement vers la cible (ease-out cubique).
export function useCountUp(target, { duration = 750, enabled = true } = {}) {
  const reduced = usePrefersReducedMotion()
  const off = !enabled || reduced
  const [v, setV] = useState(off ? target : 0)
  const from = useRef(off ? target : 0)
  useEffect(() => {
    if (off) { setV(target); from.current = target; return }
    const start = performance.now(), a = from.current
    let raf
    const tick = (t) => {
      const k = Math.min(1, (t - start) / duration)
      const cur = a + (target - a) * (1 - Math.pow(1 - k, 3))
      from.current = cur; setV(cur)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, off])
  return v
}

// Vrai au deuxième rendu : permet de déclencher une transition CSS à l'apparition.
export function useMounted() {
  const [m, setM] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setM(true)); return () => cancelAnimationFrame(id) }, [])
  return m
}
