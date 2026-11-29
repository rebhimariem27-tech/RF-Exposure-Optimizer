import { IconAlert, IconInfo } from './Icons'
import { fmt, METRICS } from '../lib/metrics'
import { TERM_OF } from '../lib/glossary'
import { useMounted } from '../lib/motion'
import { AnimatedNumber } from './Motion'
import Info from './Info'
import Art from './Art'

export function Notice({ kind = 'warn', children }) {
  return <div className={`notice ${kind === 'warn' ? '' : kind}`} role={kind === 'error' ? 'alert' : undefined}>
    {kind === 'info' ? <IconInfo /> : <IconAlert />}<div>{children}</div>
  </div>
}

export function Busy() { return <span className="spin" aria-hidden="true" /> }

export function PageHead({ title, children, actions }) {
  return <div className="page-head"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{actions && <div className="head-actions">{actions}</div>}</div>
}

export function Panel({ title, sub, actions, children, className = '' }) {
  return <section className={`panel ${className}`}>
    {(title || actions) && <div className="panel-head"><div>{title && <h3>{title}</h3>}{sub && <p>{sub}</p>}</div>{actions}</div>}
    {children}
  </section>
}

export function Tiles({ metrics, keys = ['sar10g_w_kg', 'delta_t_max_k', 'delta_vm_abs_v', 'bitrate_mbps', 'sinr_db', 'energy_consumption_j', 'infrastructure_cost'] }) {
  if (!metrics) return null
  return <div className="tiles">
    {keys.map(k => <div className="tile" key={k}>
      <span className="k">{METRICS[k].label}{TERM_OF[k] && <Info term={TERM_OF[k]} />}</span>
      <span className="v"><AnimatedNumber value={metrics[k]} /></span>
      <span className="u">{METRICS[k].unit}</span>
    </div>)}
  </div>
}

// Jauge de marge : échelle logarithmique pour les grandeurs à minimiser (SAR, ΔT),
// linéaire pour celles à maximiser (débit, SINR). Le trait noir est la limite.
export function MarginGauge({ metricKey, value, limit, limitLabel }) {
  const m = METRICS[metricKey]
  const mounted = useMounted()
  const lower = m.better === 'lower'
  let pos, over, note
  if (lower) {
    const lo = Math.log10(limit) - 7, hi = Math.log10(limit) + 0.5
    const v = Math.max(value, limit * 1e-7)
    pos = (Math.log10(v) - lo) / (hi - lo)
    over = value > limit
    const ratio = value > 0 ? limit / value : Infinity
    note = over
      ? <b className="bad">Dépasse la limite de ×{fmt(value / limit, 2)}</b>
      : <>Marge : <b>×{fmt(ratio, ratio > 100 ? 0 : 1)}</b> sous la limite</>
  } else {
    const hi = Math.max(value, limit) * 1.2 || 1
    pos = value / hi
    over = value < limit
    const diff = value - limit
    note = over
      ? <b className="bad">{fmt(Math.abs(diff))} {m.unit} sous le minimum</b>
      : <>Marge : <b>+{fmt(diff)} {m.unit}</b> au-dessus du minimum</>
  }
  const limitPos = lower ? (Math.log10(limit) - (Math.log10(limit) - 7)) / 7.5 : limit / (Math.max(value, limit) * 1.2 || 1)
  return (
    <div className="gauge-row">
      <div className="gauge-top">
        <span className="gauge-name">{m.label}{TERM_OF[metricKey] && <Info term={TERM_OF[metricKey]} />}</span>
        <span className="gauge-val"><AnimatedNumber value={value} /><small>{m.unit}</small></span>
      </div>
      <div className="gauge-track" role="img" aria-label={`${m.label} : ${fmt(value)} ${m.unit}, limite ${fmt(limit)} ${m.unit}`}>
        <div className={`gauge-fill ${lower ? 'lower' : ''} ${over ? 'over' : ''}`} style={{ width: mounted ? `${Math.max(1.5, Math.min(100, pos * 100))}%` : '0%' }} />
        <div className="gauge-limit" style={{ left: `${limitPos * 100}%` }} data-label={`${limitLabel} ${fmt(limit)} ${m.unit}`} />
      </div>
      <div className="gauge-note" style={{ marginTop: 14 }}><span>{note}</span>{lower && <span style={{ color: 'var(--faint)' }}>échelle logarithmique</span>}</div>
    </div>
  )
}

export function ConstraintGauges({ metrics, limits }) {
  return <div className="gauges">
    <MarginGauge metricKey="sar10g_w_kg" value={metrics.sar10g_w_kg} limit={limits.sar_limit_w_kg} limitLabel="Limite" />
    <MarginGauge metricKey="delta_t_max_k" value={metrics.delta_t_max_k} limit={limits.delta_t_limit_k} limitLabel="Limite" />
    <MarginGauge metricKey="bitrate_mbps" value={metrics.bitrate_mbps} limit={limits.minimum_bitrate_mbps} limitLabel="Cible" />
    <MarginGauge metricKey="sinr_db" value={metrics.sinr_db} limit={limits.minimum_sinr_db} limitLabel="Minimum" />
  </div>
}

export function Empty({ title, children, action, art }) {
  return <div className="empty">{art && <Art kind={art} />}<h3>{title}</h3><p>{children}</p>{action}</div>
}
