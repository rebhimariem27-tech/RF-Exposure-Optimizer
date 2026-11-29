import { useCallback } from 'react'
import { Logo, IconHome, IconPulse, IconTarget, IconGrid, IconAntenna, IconClock } from './components/Icons'
import { getHealth, API_BASE_URL } from './lib/api'
import { useApiHealth, useHashRoute, useRuns } from './lib/hooks'
import Overview from './pages/Overview'
import Simulation from './pages/Simulation'
import Optimization from './pages/Optimization'
import DesignSpace from './pages/DesignSpace'
import Antenna from './pages/Antenna'
import Runs from './pages/Runs'

const NAV = [
  { group: 'Pilotage', items: [['overview', 'Vue d’ensemble', IconHome]] },
  { group: 'Analyse', items: [
    ['simulation', 'Simulation', IconPulse],
    ['optimization', 'Optimisation', IconTarget],
    ['design-space', 'Espace de conception', IconGrid],
    ['antenna', 'Réseau d’antennes', IconAntenna],
  ] },
  { group: 'Historique', items: [['runs', 'Exécutions', IconClock]] },
]

export default function App() {
  const [route, go] = useHashRoute('overview')
  const runs = useRuns()
  const health = useApiHealth(useCallback(getHealth, []))
  const page = {
    overview: <Overview go={go} runs={runs.runs} health={health} />,
    simulation: <Simulation runs={runs} />,
    optimization: <Optimization runs={runs} />,
    'design-space': <DesignSpace go={go} />,
    antenna: <Antenna />,
    runs: <Runs runs={runs} />,
  }[route] || <Overview go={go} runs={runs.runs} health={health} />

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand"><Logo /><div><b>RF Exposure</b><small>Optimizer</small></div></div>
        <nav className="rail-nav" aria-label="Navigation principale">
          {NAV.map(g => <div key={g.group} style={{ display: 'contents' }}>
            <div className="rail-group">{g.group}</div>
            {g.items.map(([id, label, Icon]) => (
              <button key={id} className="rail-link" aria-current={route === id ? 'page' : undefined} onClick={() => go(id)}>
                <Icon />{label}
              </button>
            ))}
          </div>)}
        </nav>
        <div className="rail-foot">
          <span><i className={`dot ${health === 'up' ? 'up' : health === 'down' ? 'down' : ''}`} />
            {health === 'up' ? 'API connectée' : health === 'down' ? 'API hors ligne' : 'Connexion…'}</span>
          <span style={{ wordBreak: 'break-all' }}>{API_BASE_URL.replace(/^https?:\/\//, '')}</span>
        </div>
      </aside>
      <div className="stage">
        <main className="content" id="main">{page}</main>
        <footer className="page-foot">Prototype de recherche : le SAR 10 g et le potentiel membranaire sont des proxies 1D, pas des résultats de conformité réglementaire.</footer>
      </div>
    </div>
  )
}
