import { useEffect, useMemo, useRef, useState } from 'react'
import { IconSearch } from './Icons'
import { tr } from '../lib/i18n'

export default function CommandPalette({ open, onClose, items }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0)
  const input = useRef(null)
  const shown = useMemo(() => items.filter(it => it.label.toLowerCase().includes(q.trim().toLowerCase())), [items, q])
  useEffect(() => { if (open) { setQ(''); setI(0); setTimeout(() => input.current?.focus(), 20) } }, [open])
  useEffect(() => { setI(0) }, [q])
  if (!open) return null
  const run = (it) => { onClose(); setTimeout(it.run, 0) }
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(shown.length - 1, x + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(0, x - 1)) }
    else if (e.key === 'Enter' && shown[i]) { e.preventDefault(); run(shown[i]) }
  }
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={tr("Aller à")} onKeyDown={onKey}>
        <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder={tr("Aller à une page, changer le thème…")} role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={shown[i] ? `pal-${shown[i].id}` : undefined} />
        <ul id="palette-list" role="listbox">
          {shown.map((it, idx) => <li key={it.id} role="presentation"><button id={`pal-${it.id}`} role="option" aria-selected={idx === i} onMouseMove={() => setI(idx)} onClick={() => run(it)}>
            {it.icon && <it.icon />}{it.label}{it.hint && <span className="hint">{it.hint}</span>}</button></li>)}
        </ul>
        {shown.length === 0 && <div className="none"><IconSearch style={{ display: 'block', margin: '0 auto 8px' }} />{tr("Aucun résultat pour «")} {q} »</div>}
        <div className="palette-foot"><span>{tr("↑ ↓ pour naviguer")}</span><span>{tr("↵ pour ouvrir")}</span><span>{tr("Échap pour fermer")}</span></div>
      </div>
    </div>
  )
}
