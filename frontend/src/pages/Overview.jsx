import { useEffect, useState } from 'react'
import { runSimulation } from '../lib/api'
import { DEFAULT_LIMITS } from '../lib/shared'
import { fmt } from '../lib/metrics'
import { ConstraintGauges, Notice, Panel } from '../components/Parts'
import { IconLayers, IconBolt, IconTarget } from '../components/Icons'

function Wave() {
  const mk = (amp, ph, y) => Array.from({ length: 80 }, (_, i) => `${i ? 'L' : 'M'}${i * 8},${(y + amp * Math.sin(i / 5 + ph)).toFixed(1)}`).join('')
  return <svg className="hero-wave" viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {[0, 1, 2, 3, 4, 5, 6].map(i => <path key={i} d={mk(70 - i * 8, i * 0.55, 170)} fill="none" stroke={i === 2 ? '#e4472b' : '#ffffff'} strokeOpacity={i === 2 ? 1 : 0.07 + i * 0.01} strokeWidth={i === 2 ? 2.4 : 1.2} />)}
  </svg>
}

export default function Overview({ go, runs, health }) {
  const [snap, setSnap] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (health === 'down') { setErr('L’API ne répond pas. Lancez-la avec : uvicorn app.main:app --reload'); return }
    if (health !== 'up') return
    setErr('')
    runSimulation({}).then(setSnap).catch(e => setErr(e.message))
  }, [health])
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
          <button className="btn ghost" onClick={() => go('optimization')}>Optimiser une configuration</button>
        </div>
      </div>
      <Panel className="snapshot" title="Scénario de référence" sub="21 W · 8 antennes · 2,5 GHz · 50 m">
        {err && <Notice kind="error">{err}</Notice>}
        {!snap && !err && <div style={{ display: 'grid', gap: 22, marginTop: 8 }}>{[0, 1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 48 }} />)}</div>}
        {snap && <ConstraintGauges metrics={snap.metrics} limits={DEFAULT_LIMITS} />}
      </Panel>
    </section>
    <Panel title="Comment ça marche">
      <div className="how">
        <div><div className="ic"><IconLayers /></div><h3>Un modèle physique complet</h3><p>Propagation en espace libre, tissus multicouches, SAR 10 g et échauffement 1D, liaison radio avec SINR et débit.</p></div>
        <div><div className="ic"><IconBolt /></div><h3>Des marges lisibles</h3><p>Chaque indicateur est comparé à sa limite : on voit tout de suite la marge qu’il reste, pas seulement une valeur brute.</p></div>
        <div><div className="ic"><IconTarget /></div><h3>Une optimisation guidée</h3><p>Le PSO explore puissance et nombre d’antennes, et la carte de l’espace de conception montre le paysage complet.</p></div>
      </div>
    </Panel>
    {runs.length > 0 && <div style={{ marginTop: 18 }}><Panel title="Dernières exécutions" actions={<button className="btn ghost small" onClick={() => go('runs')}>Tout voir</button>}>
      <div className="table-wrap"><table><tbody>{runs.slice(0, 4).map(r => <tr key={r.id}><td>{r.kind === 'optimization' ? 'Optimisation' : 'Simulation'}</td><td>{r.title}</td><td className="r">{fmt(r.metrics.bitrate_mbps)} Mbit/s</td></tr>)}</tbody></table></div>
    </Panel></div>}
  </>
}
