import { useEffect, useId, useRef, useState } from 'react'
import { GLOSSARY } from '../lib/glossary'
import { tr } from '../lib/i18n'

// Pastille « i » : l'explication s'ouvre au survol, au focus clavier ou au toucher.
export default function Info({ term, below = false }) {
  const [open, setOpen] = useState(false)
  const id = useId(), ref = useRef(null)
  const g = GLOSSARY[term]
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !ref.current?.contains(e.target))) setOpen(false) }
    document.addEventListener('keydown', off); document.addEventListener('pointerdown', off)
    return () => { document.removeEventListener('keydown', off); document.removeEventListener('pointerdown', off) }
  }, [open])
  if (!g) return null
  return (
    <span className="info" ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-label={tr('Définition : {t}', { t: tr(g.title) })} aria-expanded={open} aria-describedby={open ? id : undefined}
        onClick={() => setOpen(o => !o)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>i</button>
      {open && <span role="tooltip" id={id} className={`tip-pop${below ? ' below' : ''}`}><b>{tr(g.title)}</b>{tr(g.text)}</span>}
    </span>
  )
}
