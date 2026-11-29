import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/motion'
import { IconPlay } from './Icons'
import Info from './Info'
import { tr } from '../lib/i18n'

const N = 14, STEPS = 46, STEP_MS = 240, CW = 960, CH = 600

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// Paysage illustratif : un bassin global (bas-droite) et un minimum local piège (bas-gauche).
const land = (x, y) => 1 - 0.95 * Math.exp(-(((x - 0.74) ** 2) / 0.025 + ((y - 0.3) ** 2) / 0.05)) - 0.62 * Math.exp(-(((x - 0.22) ** 2) / 0.03 + ((y - 0.72) ** 2) / 0.04)) + 0.035 * Math.sin(14 * x) * Math.cos(11 * y)

function makeSim(seed) {
  const rnd = mulberry(seed)
  const pos = Array.from({ length: N }, () => [rnd(), rnd()])
  const vel = Array.from({ length: N }, () => [(rnd() - .5) * .1, (rnd() - .5) * .1])
  const pb = pos.map(p => [...p]), pv = pos.map(p => land(...p))
  let gi = pv.indexOf(Math.min(...pv))
  return { rnd, pos, prev: pos.map(p => [...p]), vel, pb, pv, g: [...pb[gi]], gv: pv[gi], iter: 0, trails: pos.map(p => [[...p]]) }
}
function step(s) {
  for (let i = 0; i < N; i++) {
    s.prev[i] = [...s.pos[i]]
    for (let d = 0; d < 2; d++) {
      s.vel[i][d] = Math.max(-.12, Math.min(.12, 0.72 * s.vel[i][d] + 1.5 * s.rnd() * (s.pb[i][d] - s.pos[i][d]) + 1.5 * s.rnd() * (s.g[d] - s.pos[i][d])))
      s.pos[i][d] = Math.max(0, Math.min(1, s.pos[i][d] + s.vel[i][d]))
    }
    const v = land(...s.pos[i])
    if (v < s.pv[i]) { s.pv[i] = v; s.pb[i] = [...s.pos[i]] }
    if (v < s.gv) { s.gv = v; s.g = [...s.pos[i]] }
    s.trails[i].push([...s.pos[i]]); if (s.trails[i].length > 7) s.trails[i].shift()
  }
  s.iter++
}

export default function PsoPlayground({ compact = false }) {
  const canvas = useRef(null), bg = useRef(null), sim = useRef(null), raf = useRef(0), t0 = useRef(0)
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(true)
  const [info, setInfo] = useState({ iter: 0, best: 1 })
  const [run, setRun] = useState(1)
  const playRef = useRef(true); playRef.current = playing

  const colors = () => { const c = getComputedStyle(document.documentElement); const g = k => c.getPropertyValue(k).trim(); return { ink: g('--ink'), flow: g('--flow'), exp: g('--exposure'), surf: g('--surface-2'), muted: g('--faint') } }

  const paintBg = useCallback((col) => {
    const off = document.createElement('canvas'); off.width = 120; off.height = 75
    const x = off.getContext('2d'), img = x.createImageData(120, 75)
    const hx = (h) => { const v = h.startsWith('#') ? h.slice(1) : '000000'; const f = v.length === 3 ? v.split('').map(c => c + c).join('') : v; return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)) }
    const a = hx(col.surf), b = hx(col.flow)
    for (let j = 0; j < 75; j++) for (let i = 0; i < 120; i++) {
      const v = land(i / 119, j / 74), k = Math.pow(Math.max(0, Math.min(1, (1 - v) / 1.0)), 1.6) * 0.85
      const o = (j * 120 + i) * 4; for (let c = 0; c < 3; c++) img.data[o + c] = a[c] + (b[c] - a[c]) * k; img.data[o + 3] = 255
    }
    x.putImageData(img, 0, 0); bg.current = off
  }, [])

  const draw = useCallback((k) => {
    const cv = canvas.current, s = sim.current; if (!cv || !s) return
    const ctx = cv.getContext('2d'), col = colors()
    ctx.clearRect(0, 0, CW, CH); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bg.current, 0, 0, CW, CH)
    const P = (p) => [p[0] * (CW - 40) + 20, p[1] * (CH - 40) + 20]
    ctx.lineWidth = 2; ctx.lineCap = 'round'
    s.trails.forEach(tr => { for (let i = 1; i < tr.length; i++) { const [x1, y1] = P(tr[i - 1]), [x2, y2] = P(tr[i]); ctx.strokeStyle = col.ink; ctx.globalAlpha = (i / tr.length) * 0.3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() } })
    ctx.globalAlpha = 1
    s.pos.forEach((p, i) => { const q = [s.prev[i][0] + (p[0] - s.prev[i][0]) * k, s.prev[i][1] + (p[1] - s.prev[i][1]) * k]; const [x, y] = P(q); ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill() })
    const [gx, gy] = P(s.g), pulse = reduced ? 0 : (Math.sin(performance.now() / 260) + 1) * 4
    ctx.strokeStyle = col.exp; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(gx, gy, 12 + pulse, 0, 7); ctx.stroke()
    ctx.fillStyle = col.exp; ctx.beginPath(); ctx.arc(gx, gy, 5, 0, 7); ctx.fill()
    ctx.fillStyle = col.muted; ctx.font = '600 22px Geist Variable, system-ui, sans-serif'
    ctx.fillText(tr('2 antennes'), 28, CH - 28); ctx.fillText(tr('16 antennes'), 28, 46)
    ctx.textAlign = 'right'; ctx.fillText('21 W', CW - 28, CH - 28); ctx.textAlign = 'left'
  }, [reduced])

  // (ré)initialisation
  useEffect(() => {
    const col = colors(); paintBg(col)
    sim.current = makeSim(run * 7919)
    if (reduced) { for (let i = 0; i < STEPS; i++) step(sim.current); draw(1); setInfo({ iter: STEPS, best: sim.current.gv }); return }
    setInfo({ iter: 0, best: sim.current.gv }); t0.current = performance.now()
    const loop = (t) => {
      const s = sim.current
      if (playRef.current && s.iter < STEPS) {
        let k = (t - t0.current) / STEP_MS
        if (k >= 1) { step(s); t0.current = t; k = 0; setInfo({ iter: s.iter, best: s.gv }) }
        draw(k)
      } else draw(1)
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf.current)
  }, [run, reduced, draw, paintBg])

  // redessiner le fond au changement de thème
  useEffect(() => {
    const mo = new MutationObserver(() => paintBg(colors()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [paintBg])

  const done = info.iter >= STEPS
  return (
    <div className="pso" style={compact ? { gridTemplateColumns: '1fr' } : undefined}>
      <div>
        <canvas ref={canvas} width={CW} height={CH} role="img" aria-label={tr("Animation : 14 particules explorent un paysage de solutions et convergent vers le meilleur bassin")} />
        <div className="pso-axes"><span>{tr("Axe horizontal : puissance d’émission")}</span><span>{tr("Axe vertical : nombre d’antennes")}</span></div>
      </div>
      <div className="pso-side">
        <div className="pso-stat"><span>{tr("Itération")}</span><b>{info.iter} / {STEPS}</b></div>
        <div className="pso-stat"><span>{tr("Meilleure fitness")}<Info term="fitness" /></span><b>{info.best.toFixed(3).replace('.', ',')}</b></div>
        <div className="pso-keys">
          <span><i style={{ background: 'var(--ink)' }} />{tr("Une particule = une configuration testée")}</span>
          <span><i style={{ background: 'var(--exposure)' }} />{tr("Meilleure position de l’essaim")}</span>
          <span><i style={{ background: 'var(--flow)', opacity: .6 }} />{tr("Plus foncé = meilleure fitness")}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {!reduced && <button className="btn ghost small" onClick={() => setPlaying(p => !p)} disabled={done}>{playing ? tr('Pause') : <><IconPlay />{tr("Reprendre")}</>}</button>}
          <button className="btn small" onClick={() => { setPlaying(true); setRun(r => r + 1) }}>{tr("Rejouer")}</button>
        </div>
        <p className="caption">{done ? <><b>{tr("Convergé.")}</b> {tr("Les particules se sont regroupées sur un bassin. Selon le départ, l’essaim peut aussi se laisser piéger par le minimum local (en bas à gauche) : c’est pourquoi on fixe une graine pour reproduire un résultat.")}</> : <>{tr("Chaque particule garde en mémoire sa meilleure position et suit aussi la meilleure de l’essaim.")} <b>{tr("Illustration")}</b> {tr(": le paysage est fictif, celui du vrai PSO est calculé par le simulateur.")}</>}</p>
      </div>
    </div>
  )
}
