import { useEffect, useState } from 'react'
import { runSimulation } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { DEFAULT_LIMITS } from '../lib/shared'
import { fmt } from '../lib/metrics'
import { ConstraintGauges, Notice, Panel } from '../components/Parts'
import { IconCheck } from '../components/Icons'
import Art from '../components/Art'

// Ondes animées : chaque courbe contient deux périodes de plus, qui défilent d'une période en boucle.
function Wave() {
  const mk = (amp, ph, y) => Array.from({ length: 112 }, (_, i) => `${i ? 'L' : 'M'}${i * 8},${(y + amp * Math.sin(i / 5 + ph)).toFixed(1)}`).join('')
  return <svg className="hero-wave" viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {[0, 1, 2, 3, 4, 5, 6].map(i => {
      const hot = i === 2
      return <g key={i} className={hot ? '' : 'fadein'}>
        <path className={`w drift${hot ? ' draw' : ''}`} pathLength={hot ? 1 : undefined} style={{ '--t': `${12 + i * 3}s`, animationDirection: i % 2 && !hot ? 'reverse' : 'normal' }}
          d={mk(70 - i * 8, i * 0.55, 170)} fill="none" stroke={hot ? '#e4472b' : '#ffffff'} strokeOpacity={hot ? 1 : 0.07 + i * 0.01} strokeWidth={hot ? 2.4 : 1.2} />
      </g>
    })}
  </svg>
}

export default function Overview({ go, runs, health }) {
  const [snap, setSnap] = useState(null)
  const [err, setErr] = useState('')
  const [grid] = usePersistentState('ds:grid', null)
  useEffect(() => {
    if (health === 'down') { setErr('L’API ne répond pas. Lancez-la avec : uvicorn app.main:app --reload'); return }
    if (health !== 'up') return
    setErr('')
    runSimulation({}).then(setSnap).catch(e => setErr(e.message))
  }, [health])

  const hasSim = runs.some(r => r.kind === 'simulation'), hasOpt = runs.some(r => r.kind === 'optimization'), hasMap = !!grid
  const steps = [
    { id: 'simulation', done: hasSim, title: 'Simuler un scénario', text: 'Mesurez l’exposition et la qualité de liaison.' },
    { id: 'design-space', done: hasMap, title: 'Cartographier les options', text: 'Voyez toutes les combinaisons d’un coup d’œil.' },
    { id: 'optimization', done: hasOpt, title: 'Lancer l’optimisation', text: 'Laissez le PSO chercher le meilleur compromis.' },
  ]
  const next = steps.find(s => !s.done)?.id

  return <>
    <section className="hero">
      <div className="hero-main">
        <Wave />
        <div>
          <h1>Moins d’exposition, sans sacrifier le débit.</h1>
          <p>Simulez l’exposition aux ondes d’une station 5G/6G, mesurez son effet sur la qualité de liaison, puis laissez l’optimiseur chercher la meilleure configuration.</p>
        </div>
        <div className="hero-actions">
          <button className="btn" onClick={() => go('simulation')}>Lancer une simulation</button>
          <button className="btn ghost" onClick={() => go('learn')}>Comprendre le modèle</button>
        </div>
      </div>
      <Panel className="snapshot" title="Scénario de référence" sub="21 W · 8 antennes · 2,5 GHz · 50 m">
        {err && <Notice kind="error">{err}</Notice>}
        {!snap && !err && <div style={{ display: 'grid', gap: 22, marginTop: 8 }}>{[0, 1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 48 }} />)}</div>}
        {snap && <ConstraintGauges metrics={snap.metrics} limits={DEFAULT_LIMITS} />}
      </Panel>
    </section>

    <div className="journey" role="list" aria-label="Parcours conseillé">
      {steps.map((s, i) => <button key={s.id} role="listitem" className={`step${s.done ? ' done' : ''}${s.id === next ? ' next' : ''}`} onClick={() => go(s.id)}>
        <span className="mark">{s.done ? <IconCheck /> : i + 1}</span>
        <span><b>{s.title}</b><span>{s.done ? 'Fait — cliquez pour recommencer.' : s.text}</span></span>
      </button>)}
    </div>

    <Panel title="Pour comprendre avant de configurer" actions={<button className="btn ghost small" onClick={() => go('learn')}>Tout explorer</button>}>
      <div className="teasers">
        <button className="teaser" onClick={() => go('learn')}><Art kind="wave" className="art" /><b>D’où vient l’exposition ?</b><p>Un schéma de la station jusqu’aux tissus, avec les valeurs du simulateur en direct.</p></button>
        <button className="teaser" onClick={() => go('learn')}><Art kind="chart" className="art" /><b>Pourquoi plus de puissance ne sert pas toujours</b><p>Le débit plafonne alors que l’exposition continue de monter.</p></button>
        <button className="teaser" onClick={() => go('learn')}><Art kind="pso" className="art" /><b>Comment l’optimiseur cherche</b><p>Une animation de l’essaim de particules qui converge vers une solution.</p></button>
      </div>
    </Panel>

    {runs.length > 0 && <div className="section-gap"><Panel title="Dernières exécutions" actions={<button className="btn ghost small" onClick={() => go('runs')}>Tout voir</button>}>
      <div className="table-wrap"><table><tbody>{runs.slice(0, 4).map(r => <tr key={r.id}><td>{r.kind === 'optimization' ? 'Optimisation' : 'Simulation'}</td><td>{r.title}</td><td className="r">{fmt(r.metrics.bitrate_mbps)} Mbit/s</td></tr>)}</tbody></table></div>
    </Panel></div>}
  </>
}
