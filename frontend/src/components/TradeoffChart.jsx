import { useEffect, useMemo, useRef, useState } from 'react'
import { runSimulation } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { DEFAULT_SCENARIO, scenarioPayload } from '../lib/shared'
import { fmt } from '../lib/metrics'
import { niceTicks } from './Charts'
import Info from './Info'
import { tr } from '../lib/i18n'

const DISTANCES = [1000, 2000, 4000, 8000]
const POWERS = Array.from({ length: 14 }, (_, i) => Number((1 + (i * 20) / 13).toFixed(2)))
const W = 760, H = 330, M = { l: 62, r: 78, t: 24, b: 46 }

export default function TradeoffChart() {
  const [dist, setDist] = useState(4000)
  const [n, setN] = useState(8)
  const [scenario] = usePersistentState('scenario', DEFAULT_SCENARIO)
  const [pts, setPts] = useState(null)
  const [err, setErr] = useState('')
  const [hover, setHover] = useState(null)
  const cache = useRef(new Map())

  useEffect(() => {
    const key = `${dist}|${n}|${JSON.stringify(scenario)}`
    if (cache.current.has(key)) { setPts(cache.current.get(key)); setErr(''); return }
    let alive = true
    setErr('')
    Promise.all(POWERS.map(p => runSimulation({ design: { tx_power_w: p, n_antennas: n }, scenario: scenarioPayload({ ...scenario, distance: dist }) }).then(r => ({ p, ...r.metrics }))))
      .then(r => { if (alive) { cache.current.set(key, r); setPts(r) } })
      .catch(e => { if (alive) { setPts(null); setErr(e.message) } })
    return () => { alive = false }
  }, [dist, n, scenario])

  const g = useMemo(() => {
    if (!pts) return null
    const maxB = Math.max(...pts.map(p => p.bitrate_mbps)), maxS = Math.max(...pts.map(p => p.sar10g_w_kg))
    const bt = niceTicks(0, maxB * 1.05, 4), st = [0, 1, 2, 3, 4].map(i => (maxS * 1.05 * i) / 4)
    const bTop = bt[bt.length - 1], sTop = st[4]
    const x = p => M.l + ((p - 1) / 20) * (W - M.l - M.r)
    const yb = v => H - M.b - (v / bTop) * (H - M.t - M.b)
    const ys = v => H - M.b - (v / sTop) * (H - M.t - M.b)
    const line = (f, k) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.p).toFixed(1)},${f(p[k]).toFixed(1)}`).join('')
    const sat = pts.find(p => p.bitrate_mbps >= 0.97 * maxB)
    return { maxB, maxS, bt, st, x, yb, ys, bl: line(yb, 'bitrate_mbps'), sl: line(ys, 'sar10g_w_kg'), sat, bTop }
  }, [pts])

  const onMove = (e) => {
    if (!g) return
    const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W
    const p = 1 + ((px - M.l) / (W - M.l - M.r)) * 20
    let best = 0; pts.forEach((q, i) => { if (Math.abs(q.p - p) < Math.abs(pts[best].p - p)) best = i })
    setHover(best)
  }
  const last = pts?.[pts.length - 1]
  const first = pts?.[0]
  const insight = g && g.sat ? { p: g.sat.p, ratio: last.sar10g_w_kg / g.sat.sar10g_w_kg, gain: first ? ((last.bitrate_mbps - g.sat.bitrate_mbps) / g.sat.bitrate_mbps) * 100 : 0 } : null

  return <div>
    <div className="tradeoff-ctl">
      <div className="field" style={{ minWidth: 250 }}><div className="lab">{tr("Distance de la station")}</div>
        <div className="seg">{DISTANCES.map(d => <button key={d} type="button" aria-pressed={dist === d} onClick={() => setDist(d)}>{d >= 1000 ? `${d / 1000} km` : `${d} m`}</button>)}</div></div>
      <div className="field"><div className="lab">{tr("Antennes")}</div>
        <div className="seg">{[2, 4, 8, 16].map(v => <button key={v} type="button" aria-pressed={n === v} onClick={() => setN(v)}>{v}</button>)}</div></div>
      <div className="legend" style={{ marginLeft: 'auto' }}>
        <span><i style={{ background: 'var(--flow)' }} />{tr("Débit")}<Info term="bitrate" below /></span>
        <span><i style={{ background: 'var(--exposure)' }} />{tr("SAR 10 g (proxy)")}<Info term="sar" below /></span>
      </div>
    </div>
    {err && <div className="notice error" role="alert"><div>{err}</div></div>}
    {!g && !err && <div className="skeleton" style={{ height: 300 }} aria-label={tr("Calcul en cours")} />}
    {g && <svg key={`${dist}-${n}`} className="chart" viewBox={`0 0 ${W} ${H}`} role="img" onMouseMove={onMove} onMouseLeave={() => setHover(null)}
      aria-label={tr('Débit et exposition selon la puissance, à {d} mètres avec {n} antennes', { d: dist, n })}>
      {g.bt.map(t => <g key={t}><line className="grid" x1={M.l} x2={W - M.r} y1={g.yb(t)} y2={g.yb(t)} /><text x={M.l - 10} y={g.yb(t) + 4} textAnchor="end" style={{ fill: 'var(--flow-deep)' }}>{fmt(t, 0)}</text></g>)}
      {g.st.map((t, i) => <text key={i} x={W - M.r + 10} y={g.ys(t) + 4} style={{ fill: 'var(--exposure-deep)' }}>{t === 0 ? '0' : fmt(t, 2)}</text>)}
      <text x={M.l - 10} y={M.t - 10} textAnchor="end" style={{ fill: 'var(--flow-deep)' }}>Mbit/s</text>
      <text x={W - M.r + 10} y={M.t - 10} style={{ fill: 'var(--exposure-deep)' }}>W/kg</text>
      {[1, 6, 11, 16, 21].map(p => <text key={p} x={g.x(p)} y={H - 24} textAnchor="middle">{p} W</text>)}
      <line className="axis" x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} />
      {g.sat && g.sat.p < 20 && <g>
        <rect className="sat" x={g.x(g.sat.p)} y={M.t} width={W - M.r - g.x(g.sat.p)} height={H - M.t - M.b} />
        <line x1={g.x(g.sat.p)} x2={g.x(g.sat.p)} y1={M.t} y2={H - M.b} stroke="var(--flow)" strokeDasharray="4 4" strokeOpacity=".6" />
        <text className="tl" x={g.x(g.sat.p) + 8} y={M.t + 16}>{tr("Plateau du débit dès")} {fmt(g.sat.p, 3)} W</text>
      </g>}
      <path className="l-exp line draw" pathLength="1" d={g.sl} />
      <path className="l-flow line draw" pathLength="1" d={g.bl} />
      {hover !== null && <g className="tip">
        <line className="grid" x1={g.x(pts[hover].p)} x2={g.x(pts[hover].p)} y1={M.t} y2={H - M.b} style={{ stroke: '#aab6c2' }} />
        <circle className="pt" style={{ stroke: 'var(--flow)' }} cx={g.x(pts[hover].p)} cy={g.yb(pts[hover].bitrate_mbps)} r="5" />
        <circle className="pt" style={{ stroke: 'var(--exposure)' }} cx={g.x(pts[hover].p)} cy={g.ys(pts[hover].sar10g_w_kg)} r="5" />
        <g transform={`translate(${Math.min(Math.max(g.x(pts[hover].p) - 80, M.l), W - M.r - 164)},${M.t + 40})`}>
          <rect width="164" height="62" rx="9" />
          <text x="12" y="19">{fmt(pts[hover].p, 3)} W</text>
          <text className="sub" x="12" y="37">{tr("Débit")} {fmt(pts[hover].bitrate_mbps, 0)} Mbit/s</text>
          <text className="sub" x="12" y="53">SAR {fmt(pts[hover].sar10g_w_kg, 3)} W/kg</text>
        </g>
      </g>}
    </svg>}
    {insight && insight.p < 20 && <p className="caption" style={{ marginTop: 10 }}>
      <b>{tr("Ce que ça montre :")}</b> {tr('au-delà de {p} W, le débit n’augmente presque plus (+{g} %), alors que l’exposition continue de croître de façon linéaire (×{r} jusqu’à 21 W). C’est ce compromis que l’optimiseur cherche à placer au bon endroit.', { p: fmt(insight.p, 3), g: fmt(insight.gain, 2), r: fmt(insight.ratio, 2) })}
    </p>}
    {insight && insight.p >= 20 && <p className="caption" style={{ marginTop: 10 }}><b>{tr("Ce que ça montre :")}</b> {tr("à cette distance, le débit réclame presque toute la puissance disponible. Essayez une distance plus courte pour voir apparaître le plateau.")}</p>}
  </div>
}
