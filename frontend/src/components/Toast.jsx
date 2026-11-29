import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { IconAlert, IconCheck } from './Icons'

const Ctx = createContext(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const id = useRef(0)
  const push = useCallback((title, { detail, kind = 'ok', ms = 3800 } = {}) => {
    const n = ++id.current
    setItems(a => [...a.slice(-2), { n, title, detail, kind }])
    setTimeout(() => setItems(a => a.map(t => t.n === n ? { ...t, out: true } : t)), ms)
    setTimeout(() => setItems(a => a.filter(t => t.n !== n)), ms + 260)
  }, [])
  return <Ctx.Provider value={push}>
    {children}
    <div className="toasts" role="status" aria-live="polite">
      {items.map(t => <div key={t.n} className={`toast ${t.kind === 'ok' ? '' : 'bad'} ${t.out ? 'out' : ''}`}>
        {t.kind === 'ok' ? <IconCheck /> : <IconAlert />}<div>{t.title}{t.detail && <small>{t.detail}</small>}</div>
      </div>)}
    </div>
  </Ctx.Provider>
}
