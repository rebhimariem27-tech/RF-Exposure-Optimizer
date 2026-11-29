import { fmt } from '../lib/metrics'
import { tr } from '../lib/i18n'

const RAMPS = {
  exposure: ['#fdeee9', '#a8301a'],
  flow: ['#e5f4f5', '#085a62'],
  ink: ['#eef1f4', '#17202a'],
}
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export function ramp(name, t) {
  const [a, b] = RAMPS[name].map(hex)
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * t))
  return { bg: `rgb(${c})`, dark: t > 0.5 }
}
export function rampCss(name) { return `linear-gradient(90deg, ${RAMPS[name][0]}, ${RAMPS[name][1]})` }

export default function Heatmap({ powers, antennas, cells, metricKey, scale, rampName, selected, onSelect, optimum, digits, reveal = false }) {
  // cells[r][c] = { metrics, feasible, error }
  const vals = cells.flat().filter(c => c.metrics).map(c => c.metrics[metricKey])
  const lo = Math.min(...vals), hi = Math.max(...vals)
  const tOf = (v) => {
    if (hi === lo) return 0.5
    if (scale === 'log' && lo > 0) return (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))
    return (v - lo) / (hi - lo)
  }
  return (
    <div className="hm" style={{ gridTemplateColumns: `64px repeat(${powers.length}, minmax(0, 1fr))` }} role="grid" aria-label={tr("Carte de l’espace de conception")}>
      <div />
      {powers.map(p => <div key={p} className="hm-head">{fmt(p, 2)} W</div>)}
      {antennas.map((n, r) => (
        <div key={n} style={{ display: 'contents' }} role="row">
          <div className="hm-ylab">{n} {tr('ant.')}</div>
          {powers.map((p, c) => {
            const cell = cells[r][c]
            if (!cell.metrics) return <div key={p} className="hm-cell" style={{ background: 'var(--line)', color: 'var(--faint)', cursor: 'help' }} title={cell.error}>{tr("n/d")}</div>
            const { bg, dark } = ramp(rampName, tOf(cell.metrics[metricKey]))
            const isSel = selected && selected[0] === r && selected[1] === c
            const isOpt = optimum && optimum[0] === r && optimum[1] === c
            return <button key={p} type="button" aria-pressed={!!isSel}
              className={`hm-cell${cell.feasible ? '' : ' bad'}${isOpt ? ' opt' : ''}${reveal ? ' reveal' : ''}`}
              style={{ background: bg, color: dark ? '#fff' : '#0e141b', '--r': r, '--c': c }}
              title={tr('{n} antennes · {p} W · {s}', { n, p: fmt(p, 2), s: tr(cell.feasible ? 'contraintes respectées' : 'contraintes violées') })}
              onClick={() => onSelect([r, c])}><span>{fmt(cell.metrics[metricKey], digits)}</span></button>
          })}
        </div>
      ))}
    </div>
  )
}
