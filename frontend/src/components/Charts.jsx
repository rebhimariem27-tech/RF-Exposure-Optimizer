import { useMemo, useState } from 'react'
import { fmt } from '../lib/metrics'
import { tr } from '../lib/i18n'

export function niceTicks(min, max, count = 4) {
  if (min === max) { const d = Math.abs(min) * 0.1 || 1; min -= d; max += d }
  const span = max - min, raw = span / count
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= raw) || raw
  const start = Math.floor(min / step) * step
  const out = []
  for (let v = start; out.length < 12; v += step) { out.push(Number(v.toPrecision(12))); if (v >= max - step * 1e-9) break }
  return out
}

export function ConvergenceChart({ history }) {
  const [hover, setHover] = useState(null)
  const W = 760, H = 300, m = { l: 56, r: 18, t: 16, b: 38 }
  const geo = useMemo(() => {
    const ticks = niceTicks(Math.min(...history), Math.max(...history))
    const lo = ticks[0], hi = ticks[ticks.length - 1]
    const x = i => m.l + (history.length === 1 ? 0.5 : i / (history.length - 1)) * (W - m.l - m.r)
    const y = v => H - m.b - ((v - lo) / (hi - lo || 1)) * (H - m.t - m.b)
    const pts = history.map((v, i) => [x(i), y(v)])
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')
    const area = `${line}L${pts[pts.length - 1][0]},${H - m.b}L${pts[0][0]},${H - m.b}Z`
    const bestIdx = history.indexOf(Math.min(...history))
    // première itération atteignant la valeur finale
    const settle = history.findIndex(v => v === history[history.length - 1])
    return { ticks, x, y, pts, line, area, bestIdx, settle }
  }, [history])
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const i = Math.round(((px - m.l) / (W - m.l - m.r)) * (history.length - 1))
    setHover(Math.max(0, Math.min(history.length - 1, i)))
  }
  const step = Math.max(1, Math.ceil(history.length / 8))
  return (
    <div className="chart-wrap">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tr("Convergence du PSO : meilleure valeur de fitness par itération")}
        onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--ink)', stopOpacity: .14 }} /><stop offset="1" style={{ stopColor: 'var(--ink)', stopOpacity: 0 }} /></linearGradient></defs>
        {geo.ticks.map(t => <g key={t}><line className="grid" x1={m.l} x2={W - m.r} y1={geo.y(t)} y2={geo.y(t)} /><text x={m.l - 10} y={geo.y(t) + 4} textAnchor="end">{fmt(t, 3)}</text></g>)}
        {history.map((_, i) => (i % step === 0 || i === history.length - 1) && <text key={i} x={geo.x(i)} y={H - 14} textAnchor="middle">{i + 1}</text>)}
        <text x={(W + m.l) / 2} y={H + 4} textAnchor="middle" style={{ fontSize: 11.5 }}>{tr("Itération")}</text>
        <line className="axis" x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} />
        <path className="area" d={geo.area} />
        <path key={geo.line} className="line draw" pathLength="1" d={geo.line} />
        {geo.settle >= 0 && <g>
          <circle className="best best-pop" cx={geo.pts[geo.settle][0]} cy={geo.pts[geo.settle][1]} r="6" />
          <text x={Math.min(geo.pts[geo.settle][0] + 12, W - 130)} y={geo.pts[geo.settle][1] - 12} className="best-label" style={{ fill: 'var(--exposure-deep)', fontWeight: 600, fontSize: 12 }}>{tr("Optimum atteint à l’itération")} {geo.settle + 1}</text>
        </g>}
        {hover !== null && <g className="tip">
          <line className="grid" x1={geo.pts[hover][0]} x2={geo.pts[hover][0]} y1={m.t} y2={H - m.b} style={{ stroke: '#aab6c2' }} />
          <circle className="pt" cx={geo.pts[hover][0]} cy={geo.pts[hover][1]} r="5" />
          <g transform={`translate(${Math.min(Math.max(geo.pts[hover][0] - 62, m.l), W - 140)},${Math.max(geo.pts[hover][1] - 58, 4)})`}>
            <rect width="124" height="42" rx="8" />
            <text x="12" y="18">{tr("Itération")} {hover + 1}</text>
            <text className="sub" x="12" y="34">{tr("fitness")} {fmt(history[hover], 5)}</text>
          </g>
        </g>}
      </svg>
    </div>
  )
}

export function PolarPattern({ theta, db, steering, floor = -40 }) {
  const S = 520, cx = S / 2, cy = 262, R = 220
  const rOf = d => ((Math.max(d, floor) - floor) / -floor) * R
  const pt = (t, d) => { const a = (t * Math.PI) / 180, r = rOf(d); return [cx + r * Math.sin(a), cy - r * Math.cos(a)] }
  const step = Math.max(1, Math.floor(theta.length / 361))
  const path = theta.filter((_, i) => i % step === 0).map((t, i) => { const [x, y] = pt(t, db[i * step]); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}` }).join('') + `L${cx},${cy}Z`
  const rings = [0, -10, -20, -30, -40].filter(r => r >= floor)
  const sx = cx + R * Math.sin((steering * Math.PI) / 180), sy = cy - R * Math.cos((steering * Math.PI) / 180)
  return (
    <div className="polar-wrap">
      <svg className="polar" viewBox={`0 0 ${S} 290`} role="img" aria-label={tr('Diagramme de rayonnement, pointage {a}°', { a: steering })}>
        {rings.map(r => <g key={r}>
          <path className="ring" d={`M${cx - rOf(r)},${cy}A${rOf(r)},${rOf(r)} 0 0 1 ${cx + rOf(r)},${cy}`} />
          <text x={cx + 5} y={cy - rOf(r) + 12}>{r} dB</text>
        </g>)}
        {[-90, -60, -30, 0, 30, 60, 90].map(a => { const [x, y] = [cx + (R + 14) * Math.sin(a * Math.PI / 180), cy - (R + 14) * Math.cos(a * Math.PI / 180)]; return <g key={a}>
          <line className="spoke" x1={cx} y1={cy} x2={cx + R * Math.sin(a * Math.PI / 180)} y2={cy - R * Math.cos(a * Math.PI / 180)} />
          <text x={x} y={y + 4} textAnchor="middle">{a}°</text></g> })}
        <path className="beam" d={path} />
        <line className="steer" x1={cx} y1={cy} x2={sx} y2={sy} />
        <circle className="hub" cx={cx} cy={cy} r="4" />
      </svg>
    </div>
  )
}
