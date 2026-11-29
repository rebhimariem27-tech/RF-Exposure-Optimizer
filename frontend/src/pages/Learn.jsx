import { GLOSSARY } from '../lib/glossary'
import ExposureScene from '../components/ExposureScene'
import TradeoffChart from '../components/TradeoffChart'
import PsoPlayground from '../components/PsoPlayground'
import { PageHead, Panel } from '../components/Parts'
import { tr } from '../lib/i18n'

const SECTIONS = [['exposure', 'Exposition'], ['tradeoff', 'Compromis'], ['pso', 'Optimisation'], ['lexique', 'Lexique']]
const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })

export default function Learn() {
  return <>
    <PageHead title={tr("Comprendre le modèle")}>{tr("Trois schémas interactifs, branchés sur le simulateur, pour voir d’où vient l’exposition, pourquoi plus de puissance n’est pas toujours utile, et comment l’optimiseur cherche.")} </PageHead>
    <div className="learn-nav">{SECTIONS.map(([id, l]) => <button key={id} className="chip" onClick={() => jump(id)}>{tr(l)}</button>)}</div>
    <div className="stack">
      <section id="exposure" style={{ scrollMarginTop: 20 }}><Panel title={tr("Du mât à la tête : où part l’énergie ?")} sub={tr("Déplacez les curseurs : les valeurs affichées sont calculées en direct par l’API.")}>
        <ExposureScene />
      </Panel></section>
      <section id="tradeoff" style={{ scrollMarginTop: 20 }}><Panel title={tr("Le compromis : débit contre exposition")} sub={tr("14 simulations lancées à la volée, de 1 W à 21 W. Survolez la courbe pour lire les valeurs.")}>
        <TradeoffChart />
      </Panel></section>
      <section id="pso" style={{ scrollMarginTop: 20 }}><Panel title={tr("Comment l’optimiseur trouve une bonne configuration")} sub={tr("Un essaim de particules explore l’espace puissance × antennes.")}>
        <PsoPlayground />
      </Panel></section>
      <section id="lexique" style={{ scrollMarginTop: 20 }}><Panel title={tr("Lexique")}>
        <dl className="lex">{Object.values(GLOSSARY).map(g => <div key={g.title}><dt>{tr(g.title)}</dt><dd>{tr(g.text)}</dd></div>)}</dl>
      </Panel></section>
    </div>
  </>
}
