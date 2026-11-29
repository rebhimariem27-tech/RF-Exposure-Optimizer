import { GLOSSARY } from '../lib/glossary'
import ExposureScene from '../components/ExposureScene'
import TradeoffChart from '../components/TradeoffChart'
import PsoPlayground from '../components/PsoPlayground'
import { PageHead, Panel } from '../components/Parts'

const SECTIONS = [['exposure', 'Exposition'], ['tradeoff', 'Compromis'], ['pso', 'Optimisation'], ['lexique', 'Lexique']]
const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })

export default function Learn() {
  return <>
    <PageHead title="Comprendre le modèle">
      Trois schémas interactifs, branchés sur le simulateur, pour voir d’où vient l’exposition, pourquoi plus de puissance n’est pas toujours utile, et comment l’optimiseur cherche.
    </PageHead>
    <div className="learn-nav">{SECTIONS.map(([id, l]) => <button key={id} className="chip" onClick={() => jump(id)}>{l}</button>)}</div>
    <div className="stack">
      <section id="exposure" style={{ scrollMarginTop: 20 }}><Panel title="Du mât à la tête : où part l’énergie ?" sub="Déplacez les curseurs : les valeurs affichées sont calculées en direct par l’API.">
        <ExposureScene />
      </Panel></section>
      <section id="tradeoff" style={{ scrollMarginTop: 20 }}><Panel title="Le compromis : débit contre exposition" sub="14 simulations lancées à la volée, de 1 W à 21 W. Survolez la courbe pour lire les valeurs.">
        <TradeoffChart />
      </Panel></section>
      <section id="pso" style={{ scrollMarginTop: 20 }}><Panel title="Comment l’optimiseur trouve une bonne configuration" sub="Un essaim de particules explore l’espace puissance × antennes.">
        <PsoPlayground />
      </Panel></section>
      <section id="lexique" style={{ scrollMarginTop: 20 }}><Panel title="Lexique">
        <dl className="lex">{Object.values(GLOSSARY).map(g => <div key={g.title}><dt>{g.title}</dt><dd>{g.text}</dd></div>)}</dl>
      </Panel></section>
    </div>
  </>
}
