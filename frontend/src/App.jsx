import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Logo, IconHome, IconPulse, IconTarget, IconGrid, IconAntenna, IconClock, IconBook, IconSun, IconMoon, IconSearch, IconGlobe } from './components/Icons'
import { getHealth, API_BASE_URL } from './lib/api'
import { useApiHealth, useHashRoute, useRuns, useTheme } from './lib/hooks'
import { tr, useLang, setLang } from './lib/i18n'
import { ToastProvider } from './components/Toast'
import CommandPalette from './components/CommandPalette'
import Overview from './pages/Overview'
import Simulation from './pages/Simulation'
import Optimization from './pages/Optimization'
import DesignSpace from './pages/DesignSpace'
import Antenna from './pages/Antenna'
import Learn from './pages/Learn'
import Runs from './pages/Runs'

const NAV = [
  { group: 'Pilotage', items: [['overview', 'Vue d’ensemble', IconHome], ['learn', 'Comprendre', IconBook]] },
  { group: 'Analyse', items: [
    ['simulation', 'Simulation', IconPulse],
    ['optimization', 'Optimisation', IconTarget],
    ['design-space', 'Espace de conception', IconGrid],
    ['antenna', 'Réseau d’antennes', IconAntenna],
  ] },
  { group: 'Historique', items: [['runs', 'Exécutions', IconClock]] },
]
const TITLES = Object.fromEntries(NAV.flatMap(g => g.items.map(([id, l]) => [id, l])))
const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)

function Shell() {
  const [route, go] = useHashRoute('overview')
  const runs = useRuns()
  const health = useApiHealth(useCallback(getHealth, []))
  const [theme, toggleTheme] = useTheme()
  const lang = useLang()
  const [palette, setPalette] = useState(false)
  const main = useRef(null)
  const first = useRef(true)

  // Titre de l'onglet + focus sur le contenu à chaque changement de page (lecteurs d'écran, clavier).
  useEffect(() => {
    document.title = `${tr(TITLES[route] || 'Vue d’ensemble')} · RF Exposure Optimizer`
    if (first.current) { first.current = false; return }
    main.current?.focus({ preventScroll: true })
  }, [route])

  useEffect(() => {
    const on = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p) } }
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on)
  }, [])

  const items = useMemo(() => [
    ...NAV.flatMap(g => g.items.map(([id, label, icon]) => ({ id, label: tr(label), icon, hint: tr(g.group), run: () => go(id) }))),
    { id: 'theme', label: theme === 'dark' ? tr('Passer au thème clair') : tr('Passer au thème sombre'), icon: theme === 'dark' ? IconSun : IconMoon, hint: tr('Affichage'), run: toggleTheme },
    { id: 'lang', label: lang === 'fr' ? 'English — passer en anglais' : 'Français — switch to French', icon: IconGlobe, hint: tr('Langue'), run: () => setLang(lang === 'fr' ? 'en' : 'fr') },
  ], [theme, lang, go, toggleTheme])

  const page = {
    overview: <Overview go={go} runs={runs.runs} health={health} />
, learn:
 <Learn />
, simulation:
 <Simulation runs={runs} />
, optimization:
 <Optimization runs={runs} />
, 'design-space':
 <DesignSpace go={go} />
, antenna:
 <Antenna />
, runs:
 <Runs runs={runs} />,
  }[route] || <Overview go={go} runs={runs.runs} health={health} />

  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>{tr("Aller au contenu")}</a>
      <aside className="rail">
        <div className="brand"><Logo /><div><b>{tr("RF Exposure")}</b><small>{tr("Optimizer")}</small></div></div>
        <nav className="rail-nav" aria-label={tr("Navigation principale")}>
          {NAV.map(g => <div key={g.group} style={{ display: 'contents' }}>
            <div className="rail-group">{tr(g.group)}</div>
            {g.items.map(([id, label, Icon]) => (
              <button key={id} className="rail-link" aria-current={route === id ? 'page' : undefined} onClick={() => go(id)}>
                <Icon />{tr(label)}
              </button>
            ))}
          </div>)}
        </nav>
        <div className="rail-foot">
          <span><i className={`dot ${health === 'up' ? 'up' : health === 'down' ? 'down' : ''}`} />
            {health === 'up' ? tr('API connectée') : health === 'down' ? tr('API hors ligne') : tr('Connexion…')}</span>
          <span style={{ wordBreak: 'break-all' }}>{API_BASE_URL.replace(/^https?:\/\//, '')}</span>
          <div className="rail-tools">
            <button className="rail-btn" onClick={() => setPalette(true)} aria-label={tr("Ouvrir la recherche rapide")}><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><IconSearch width={15} height={15} />{tr("Aller à…")}</span><span className="kbd">{isMac ? '⌘' : 'Ctrl'} K</span></button>
            <button className="rail-btn icon" onClick={toggleTheme} aria-label={theme === 'dark' ? tr('Passer au thème clair') : tr('Passer au thème sombre')}>{theme === 'dark' ? <IconSun width={16} height={16} /> : <IconMoon width={16} height={16} />}</button>
            <button className="rail-btn icon" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'} title={lang === 'fr' ? 'English' : 'Français'} style={{ fontWeight: 650, fontSize: 12.5 }}>{lang === 'fr' ? 'EN' : 'FR'}</button>
          </div>
        </div>
      </aside>
      <div className="stage">
        <main className="content" id="main" tabIndex={-1} ref={main}><div key={route} className="page-enter">{page}</div></main>
        <footer className="page-foot">{tr("Prototype de recherche : le SAR 10 g et le potentiel membranaire sont des proxies 1D, pas des résultats de conformité réglementaire.")}</footer>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} items={items} />
    </div>
  )
}

export default function App() { const lang = useLang(); return <ToastProvider><Shell key={lang} /></ToastProvider> }
