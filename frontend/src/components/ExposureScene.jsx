import { useEffect, useState } from 'react'
import { runSimulation } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { DEFAULT_SCENARIO, scenarioPayload } from '../lib/shared'
import { fmt } from '../lib/metrics'
import { AnimatedNumber } from './Motion'
import Info from './Info'
import { tr } from '../lib/i18n'

// Couches réelles du simulateur (épaisseurs en mm) — dessinées à l'échelle ×4,2.
const LAYERS = [
  ['Peau', 2, '#e8b7a0'], ['Graisse', 3, '#f1dfa4'], ['Os', 6, '#d6d1c4'], ['LCR', 2, '#9ccfe6'], ['Cerveau', 20, '#d8a8b8'],
]
const K = 5, AX = 76, CY = 144, W = 760, H = 290
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const distOf = (t) => Math.round(5 * Math.pow(100, t))

export default function ExposureScene() {
  const [power, setPower] = useState(21)
  const [n, setN] = useState(8)
  const [t, setT] = useState(0.5) // 0..1 -> 5..500 m (échelle log)
  const [scenario] = usePersistentState('scenario', DEFAULT_SCENARIO)
  const [m, setM] = useState(null)
  const [err, setErr] = useState('')
  const d = distOf(t)

  useEffect(() => {
    const id = setTimeout(() => {
      runSimulation({ design: { tx_power_w: power, n_antennas: n }, scenario: scenarioPayload({ ...scenario, distance: d }) })
        .then(r => { setM(r.metrics); setErr('') }).catch(e => setErr(e.message))
    }, 220)
    return () => clearTimeout(id)
  }, [power, n, d, scenario])

  const headX = 330 + t * 250
  const total = LAYERS.reduce((a, l) => a + l[1], 0) * K
  const intensity = m ? clamp((Math.log10(m.sar10g_w_kg) + 9.5) / 5.5, 0.1, 0.95) : 0.4
  const half = 70 / Math.sqrt(n)
  const rad = (a) => (a * Math.PI) / 180
  const R = 100, ax1 = AX + R * Math.cos(rad(half)), dy = R * Math.sin(rad(half))
  const arc = `M${ax1.toFixed(1)},${(CY - dy).toFixed(1)}A${R},${R} 0 0 1 ${ax1.toFixed(1)},${(CY + dy).toFixed(1)}`
  const smax = (headX - AX - 6) / R
  const op = 0.35 + 0.6 * clamp(power / 30, 0, 1)
  const gap = n > 1 ? Math.min(18, 104 / (n - 1)) : 0
  const stops = [0, .06, .15, .3, .5, .75, 1]

  let x = 0
  const cuts = LAYERS.map(([name, mm, col], i) => { const w = mm * K; const o = { name, w, x, col, mid: x + w / 2, i }; x += w; return o })

  return (
    <div className="scene-wrap">
      <div>
        <svg className="scene" viewBox={`0 0 ${W} ${H}`} role="img"
          aria-label={tr('Schéma : une station de {n} antennes émet à {p} W vers une tête située à {d} mètres, traversant peau, graisse, os, liquide céphalo-rachidien et cerveau.', { n, p: power, d })}>
          <defs>
            <linearGradient id="heat" x1="0" x2="1" y1="0" y2="0">
              {stops.map(s => <stop key={s} offset={s} stopColor="#e4472b" stopOpacity={(intensity * Math.exp(-s * 3.4)).toFixed(3)} />)}
            </linearGradient>
            <clipPath id="headclip"><rect x="0" y="0" width={total} height="170" rx="16" /></clipPath>
          </defs>
          {/* ondes émises */}
          <g style={{ '--ox': `${AX}px`, '--oy': `${CY}px`, '--smax': smax, '--o': op }}>
            {[0, 1, 2, 3].map(i => <path key={i} className="arc" d={arc} style={{ '--i': i, strokeWidth: 1.4 + power / 25 }} />)}
          </g>
          {/* antennes */}
          <rect x={AX - 9} y={CY - 76} width="12" height="152" rx="5" fill="var(--surface)" stroke="var(--line-strong)" />
          {Array.from({ length: n }, (_, i) => <circle key={i} className="elem pulse" style={{ '--i': i }} cx={AX - 3} cy={CY + (i - (n - 1) / 2) * gap} r={n > 8 ? 2.6 : 3.6} />)}
          <text className="lbl" x={AX - 9} y={CY + 100}>{tr("Station")}</text>
          <text x={AX - 9} y={CY + 116}>{tr('{n} antennes · {p} W', { n, p: fmt(power, 3) })}</text>
          {/* tête */}
          <g className="head" style={{ transform: `translate(${headX}px, ${CY - 85}px)` }}>
            <g clipPath="url(#headclip)">
              {cuts.map(c => <rect key={c.name} x={c.x} y="0" width={c.w + .5} height="170" fill={c.col} />)}
              <rect x="0" y="0" width={total} height="170" fill="url(#heat)" />
            </g>
            <rect x="0" y="0" width={total} height="170" rx="16" fill="none" stroke="var(--line-strong)" />
            <text x="0" y="190">{tr("Absorption décroissante avec la profondeur")}</text>
          </g>
          {/* cote de distance */}
          <g>
            <line className="dim" x1={AX + 4} x2={headX} y1={H - 22} y2={H - 22} />
            <line className="dim" x1={AX + 4} x2={AX + 4} y1={H - 28} y2={H - 16} />
            <line className="dim" x1={headX} x2={headX} y1={H - 28} y2={H - 16} />
            <text className="lbl" x={(AX + headX) / 2} y={H - 30} textAnchor="middle">{d} m</text>
          </g>
        </svg>
        <ul className="layer-key" aria-label={tr("Couches de tissus du modèle (épaisseurs réelles)")}>
          {LAYERS.map(([name, mm, col]) => <li key={name}><i style={{ background: col }} />{tr(name)}<span>{mm} mm</span></li>)}
        </ul>
        <p className="caption" style={{ marginTop: 12 }}>
          <b>{tr("Lecture :")}</b> {tr("à puissance égale,")} <b>{tr("plus d’antennes")}</b> {tr("resserrent le faisceau et augmentent le gain, donc l’exposition.")} <b>{tr("S’éloigner")}</b> {tr('dilue l’énergie.')}
          {tr('Les épaisseurs de tissus sont celles du simulateur ; l’intensité du rouge est relative et suit le SAR calculé.')}
        </p>
      </div>
      <div className="scene-side">
        <div className="fields">
          <div className="field"><div className="lab"><span>{tr("Puissance")}</span><span className="hint num">{fmt(power, 3)} W</span></div>
            <input type="range" aria-label={tr("Puissance")} min="1" max="50" step="0.5" value={power} style={{ '--p': `${((power - 1) / 49) * 100}%` }} onChange={e => setPower(Number(e.target.value))} /></div>
          <div className="field"><div className="lab"><span>{tr("Antennes")}</span></div>
            <div className="seg" role="group" aria-label={tr("Nombre d’antennes")}>{[2, 4, 8, 16].map(v => <button key={v} type="button" aria-pressed={n === v} onClick={() => setN(v)}>{v}</button>)}</div></div>
          <div className="field"><div className="lab"><span>{tr("Distance")}</span><span className="hint num">{d} m</span></div>
            <input type="range" aria-label={tr("Distance")} min="0" max="1" step="0.01" value={t} style={{ '--p': `${t * 100}%` }} onChange={e => setT(Number(e.target.value))} /></div>
        </div>
        {err ? <div className="notice error" role="alert"><div>{err.includes('Fraunhofer') ? tr('Distance trop courte pour ce nombre d’antennes : le modèle champ lointain n’est pas valable.') : err}</div></div>
          : <div className="mini-tiles">
            <div className="tile"><span className="k">{tr("SAR 10 g (proxy)")}<Info term="sar" /></span><span className="v">{m ? fmt(m.sar10g_w_kg) : '…'}</span><span className="u">W/kg</span></div>
            <div className="tile"><span className="k">{tr("Élévation de température")}<Info term="delta_t" /></span><span className="v">{m ? fmt(m.delta_t_max_k) : '…'}</span><span className="u">K</span></div>
            <div className="tile"><span className="k">{tr("Débit")}<Info term="bitrate" /></span><span className="v">{m ? <AnimatedNumber value={m.bitrate_mbps} digits={0} /> : '…'}</span><span className="u">Mbit/s</span></div>
          </div>}
      </div>
    </div>
  )
}
