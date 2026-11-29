import { useId } from 'react'
import { tr } from '../lib/i18n'

// Champ numérique avec unité, curseur optionnel et validation.
export function NumberField({ label, hint, unit, value, onChange, min, max, step = 'any', slider = false, sliderMax }) {
  const id = useId()
  const n = Number(value)
  const bad = (value === '' || Number.isNaN(n)) ? tr('Valeur requise') : (min !== undefined && n < min) ? tr('Minimum {v}', { v: min }) : (max !== undefined && n > max) ? tr('Maximum {v}', { v: max }) : null
  const top = sliderMax ?? max
  const pct = min !== undefined && top !== undefined && !Number.isNaN(n) ? Math.min(100, Math.max(0, ((n - min) / (top - min)) * 100)) : 0
  return (
    <div className={`field${bad ? ' invalid' : ''}`}>
      <label htmlFor={id}>{label}{hint && <span className="hint">{hint}</span>}</label>
      <div className="input-wrap">
        <input id={id} type="number" inputMode="decimal" value={value} min={min} max={max} step={step}
          aria-invalid={!!bad} onChange={e => onChange(e.target.value)} />
        {unit && <span className="unit">{unit}</span>}
      </div>
      {slider && min !== undefined && top !== undefined && (
        <input type="range" aria-label={tr('{label} (curseur)', { label })} min={min} max={top} step={step === 'any' ? (top - min) / 200 : step}
          value={Number.isNaN(n) ? min : n} style={{ '--p': `${pct}%` }} onChange={e => onChange(e.target.value)} />
      )}
      {bad && <div className="err" role="alert">{bad}</div>}
    </div>
  )
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="field">
      <div className="lab">{label}</div>
      <div className="seg" role="group" aria-label={label}>
        {options.map(o => (
          <button key={o} type="button" aria-pressed={Number(value) === o} onClick={() => onChange(o)}>{o}</button>
        ))}
      </div>
    </div>
  )
}

export function hasErrors(form, rules) {
  return Object.entries(rules).some(([k, [min, max]]) => {
    const n = Number(form[k])
    return form[k] === '' || Number.isNaN(n) || (min !== undefined && n < min) || (max !== undefined && n > max)
  })
}
