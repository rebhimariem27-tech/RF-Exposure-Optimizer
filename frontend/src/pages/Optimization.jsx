import { useState } from 'react'
import { runOptimization } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { DEFAULT_LIMITS, DEFAULT_SCENARIO, SCENARIO_RULES, LIMIT_RULES, scenarioPayload, limitsPayload } from '../lib/shared'
import { METRICS, COMPONENT_LABELS, VIOLATION_LABELS, fmt, pct, isImproved, downloadFile } from '../lib/metrics'
import { NumberField, hasErrors } from '../components/Field'
import LimitsFields from '../components/LimitsFields'
import { ConvergenceChart } from '../components/Charts'
import { Busy, Empty, Notice, PageHead, Panel, Tiles } from '../components/Parts'
import { IconDownload, IconPlay } from '../components/Icons'
import { useToast } from '../components/Toast'
import { AnimatedNumber } from '../components/Motion'
import PsoPlayground from '../components/PsoPlayground'
import Info from '../components/Info'
import { tr } from '../lib/i18n'

const WEIGHT_KEYS = ['sar', 'temperature', 'membrane', 'energy', 'qos', 'cost']
const WEIGHT_PRESETS = {
  'Équilibré': { sar: 1, temperature: 1, membrane: 1, energy: 1, qos: 1, cost: 1 },
  'Prudence': { sar: 4, temperature: 3, membrane: 3, energy: 1, qos: 1, cost: 1 },
  'Performance': { sar: 1, temperature: 1, membrane: 1, energy: 1, qos: 5, cost: 1 },
  'Sobriété': { sar: 1, temperature: 1, membrane: 1, energy: 4, qos: 1, cost: 4 },
}
const COMPARE_KEYS = ['sar10g_w_kg', 'delta_t_max_k', 'delta_vm_abs_v', 'bitrate_mbps', 'sinr_db', 'energy_consumption_j', 'infrastructure_cost']
const initialForm = { particles: 12, iterations: 20, minPower: 1, maxPower: 21, antennas: [2, 4, 8, 16], seed: 42, basePower: 21, baseAntennas: 8 }
const TABS = [['scenario', 'Scénario'], ['search', 'PSO'], ['limits', 'Limites'], ['weights', 'Objectifs']]

export default function Optimization({ runs }) {
  const [form, setForm] = usePersistentState('opt:form', initialForm)
  const [scenario, setScenario] = usePersistentState('scenario', DEFAULT_SCENARIO)
  const [limits, setLimits] = usePersistentState('limits', DEFAULT_LIMITS)
  const [weights, setWeights] = usePersistentState('opt:weights', WEIGHT_PRESETS['Équilibré'])
  const [data, setData] = usePersistentState('last:optimization', null)
  const [tab, setTab] = useState('search')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }))
  const wSum = WEIGHT_KEYS.reduce((a, k) => a + Number(weights[k]), 0)
  const invalid = hasErrors(scenario, SCENARIO_RULES) || hasErrors(limits, LIMIT_RULES) || wSum <= 0 || form.antennas.length === 0
    || hasErrors(form, { particles: [2, 200], iterations: [1, 1000], minPower: [0.01], maxPower: [0.02], basePower: [0.01] })
    || Number(form.minPower) >= Number(form.maxPower)
    || form.antennas.length < 1

  const toggleAntenna = (n) => setForm(f => ({ ...f, antennas: f.antennas.includes(n) ? f.antennas.filter(x => x !== n) : [...f.antennas, n].sort((a, b) => a - b) }))

  async function run() {
    setBusy(true); setError('')
    try {
      const ant = [...form.antennas].sort((a, b) => a - b)
      const base = Number(form.baseAntennas)
      const payload = {
        scenario: scenarioPayload(scenario),
        baseline_design: { tx_power_w: Number(form.basePower), n_antennas: ant.includes(base) ? base : ant[ant.length - 1] },
        pso: { n_particles: Number(form.particles), n_iterations: Number(form.iterations), seed: Number(form.seed) },
        bounds: { min_tx_power_w: Number(form.minPower), max_tx_power_w: Number(form.maxPower), min_antennas: Math.max(2, ant[0] === ant[ant.length - 1] ? 2 : ant[0]), max_antennas: ant[ant.length - 1] === ant[0] ? Math.max(4, ant[0] + 2) : ant[ant.length - 1] },
        allowed_antennas: ant,
        weights: Object.fromEntries(WEIGHT_KEYS.map(k => [k, Number(weights[k]) / wSum])),
        constraints: limitsPayload(limits),
        references: { bitrate_target_mbps: Number(limits.minimum_bitrate_mbps), sar_ref_w_kg: Number(limits.sar_limit_w_kg), delta_t_ref_k: Number(limits.delta_t_limit_k) },
      }
      const result = await runOptimization(payload)
      setData({ ...result, _limits: limitsPayload(limits) })
      const o = result.optimization
      toast(tr('Optimisation terminée'), { detail: tr('{p} W · {n} antennes', { p: fmt(o.best_design.tx_power_w, 2), n: o.best_design.n_antennas }) })
      runs.add({ kind: 'optimization', title: tr('PSO → {p} W · {n} antennes', { p: fmt(o.best_design.tx_power_w, 2), n: o.best_design.n_antennas }), metrics: o.metrics, result })
    } catch (e) { setError(e.message); toast(tr('Optimisation impossible'), { kind: 'bad' }) } finally { setBusy(false) }
  }

  const o = data?.optimization
  const lim = data?._limits || limitsPayload(limits)
  const bigMargin = o && o.metrics.sar10g_w_kg < lim.sar_limit_w_kg / 1000 && o.metrics.delta_t_max_k < lim.delta_t_limit_k / 1000

  return <>
    <PageHead title={tr("Optimisation PSO")}
      actions={data && <button className="btn ghost small" onClick={() => { downloadFile('optimisation.json', JSON.stringify(data, null, 2)); toast(tr('Export téléchargé'), { detail: 'optimisation.json' }) }}><IconDownload />{tr("Exporter")}</button>}>
      {tr('Un essaim de particules explore les couples puissance / nombre d’antennes et évalue chacun avec le simulateur physique.')}
    </PageHead>
    <div className="workbench">
      <aside>
        <Panel>
          <div className="tabs" role="tablist">{TABS.map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{tr(l)}</button>)}</div>
          {tab === 'scenario' && <div className="fields">
            <NumberField label={tr("Fréquence")} unit="GHz" value={scenario.frequency} min={0.1} max={6} step="0.1" slider onChange={v => setScenario({ ...scenario, frequency: v })} />
            <NumberField label={tr("Distance")} unit="m" value={scenario.distance} min={0.1} step="1" onChange={v => setScenario({ ...scenario, distance: v })} />
            <NumberField label={tr("Bande passante")} unit="MHz" value={scenario.bandwidth} min={0.1} step="10" onChange={v => setScenario({ ...scenario, bandwidth: v })} />
            <NumberField label={tr("Durée d’exposition")} unit="s" value={scenario.duration} min={0.1} step="10" onChange={v => setScenario({ ...scenario, duration: v })} />
            <div className="form-sep" /><div className="form-title">{tr("Configuration initiale (point de comparaison)")}</div>
            <NumberField label={tr("Puissance initiale")} unit="W" value={form.basePower} min={0.01} step="0.5" onChange={set('basePower')} />
            <div className="field"><div className="lab">{tr("Antennes initiales")}</div>
              <div className="seg">{[2, 4, 8, 16].map(n => <button key={n} type="button" aria-pressed={Number(form.baseAntennas) === n} onClick={() => set('baseAntennas')(n)}>{n}</button>)}</div></div>
          </div>}
          {tab === 'search' && <div className="fields">
            <NumberField label={tr("Particules")} hint={tr("plus = plus exhaustif")} value={form.particles} min={2} max={200} step="1" slider onChange={set('particles')} />
            <NumberField label={tr("Itérations")} value={form.iterations} min={1} max={1000} step="1" slider onChange={set('iterations')} />
            <NumberField label={tr("Puissance minimale")} unit="W" value={form.minPower} min={0.01} step="0.5" onChange={set('minPower')} />
            <NumberField label={tr("Puissance maximale")} unit="W" value={form.maxPower} min={0.02} step="0.5" onChange={set('maxPower')} />
            <div className="field"><div className="lab">{tr("Nombres d’antennes autorisés")}</div>
              <div className="chips">{[2, 4, 8, 16].map(n => <button key={n} type="button" className="chip" aria-pressed={form.antennas.includes(n)} onClick={() => toggleAntenna(n)}>{n}</button>)}</div></div>
            <NumberField label={tr("Graine aléatoire")} hint={tr("reproductibilité")} value={form.seed} step="1" onChange={set('seed')} />
          </div>}
          {tab === 'limits' && <LimitsFields limits={limits} onChange={setLimits} />}
          {tab === 'weights' && <div className="fields">
            <div className="chips">{Object.keys(WEIGHT_PRESETS).map(n => <button key={n} type="button" className="chip" onClick={() => setWeights(WEIGHT_PRESETS[n])}>{tr(n)}</button>)}</div>
            {WEIGHT_KEYS.map(k => <div className="weight-row" key={k}>
              <label className="lab" htmlFor={`w-${k}`}>{tr(COMPONENT_LABELS[k])}</label>
              <output>{wSum > 0 ? Math.round(Number(weights[k]) / wSum * 100) : 0} %</output>
              <input id={`w-${k}`} type="range" min="0" max="10" step="1" value={weights[k]} style={{ '--p': `${weights[k] * 10}%` }} onChange={e => setWeights({ ...weights, [k]: Number(e.target.value) })} />
            </div>)}
            {wSum <= 0 && <div className="err" style={{ color: 'var(--exposure-deep)' }}>{tr("Au moins un objectif doit avoir un poids.")}</div>}
          </div>}
          <div style={{ marginTop: 20 }}>
            <button className="btn" style={{ width: '100%' }} disabled={busy || invalid} onClick={run}>{busy ? <Busy /> : <IconPlay />}{busy ? tr('Optimisation en cours…') : tr('Lancer l’optimisation')}</button>
            {invalid && !busy && <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 8 }}>{tr('Corrigez les champs signalés (onglets Scénario, PSO, Limites, Objectifs).')}</p>}
          </div>
        </Panel>
      </aside>
      <div className="stack">
        {error && <Notice kind="error"><b>{tr("Optimisation impossible.")}</b> {error}</Notice>}
        {busy && !o && <div className="skeleton" style={{ height: 220 }} aria-label={tr("Calcul en cours")} />}
        {!o && !busy && !error && <>
          <Empty art="pso" title={tr("Aucune optimisation lancée")}>{tr("Réglez les paramètres à gauche, puis lancez le PSO. Le résultat apparaît ici avec la comparaison avant / après.")}</Empty>
          <Panel title={tr("En attendant : comment ça cherche ?")} sub={tr("Illustration animée du principe de l’essaim de particules.")}><PsoPlayground compact /></Panel>
        </>}
        {o && <>
          <section className="verdict">
            <div>
              <h2>{tr("Configuration retenue par le PSO")}<Info term="pso" below /></h2>
              <div className="big">
                <div><span>{tr("Puissance")}</span><b><AnimatedNumber value={o.best_design.tx_power_w} digits={2} /><small>W</small></b></div>
                <div><span>{tr("Antennes")}</span><b><AnimatedNumber value={o.best_design.n_antennas} digits={0} /></b></div>
              </div>
              <div style={{ marginTop: 20 }}><span className={`pill ${o.feasible ? 'ok' : 'warn'}`}>{o.feasible ? tr('Toutes les contraintes respectées') : tr('Contraintes non respectées')}</span></div>
            </div>
            <div className="side">
              <div className="row"><span>{tr("Fitness totale")}<Info term="fitness" below /></span><b>{fmt(o.total_fitness, 5)}</b></div>
              <div className="row"><span>{tr("Valeur de l’objectif")}</span><b>{fmt(o.objective_value, 5)}</b></div>
              <div className="row"><span>{tr("Pénalité de contraintes")}</span><b>{fmt(o.constraint_penalty, 5)}</b></div>
              <div className="row"><span>{tr("Itérations")}</span><b>{o.pso.iterations}</b></div>
            </div>
          </section>
          {bigMargin && <Notice kind="info"><b>{tr("L’exposition ne contraint pas cette optimisation.")}</b> {tr("Le SAR et l’élévation de température sont plus de 1 000 fois sous leurs limites : l’optimum est dicté par l’énergie et le coût, donc par les bornes minimales. Réduisez la distance ou augmentez les bornes de puissance pour étudier un vrai compromis.")}</Notice>}
          <Panel title={tr("Convergence")} sub={tr("Meilleure fitness trouvée à chaque itération (plus bas = meilleur)")}>
            <ConvergenceChart history={o.pso.history} />
          </Panel>
          <Panel title={tr("Avant / après optimisation")} sub={tr("Variation relative entre la configuration initiale et la configuration retenue.")}>
            <div className="table-wrap"><table>
              <thead><tr><th>{tr("Indicateur")}</th><th className="r">{tr("Initial")}</th><th className="r">{tr("Optimisé")}</th><th className="r">{tr("Variation")}</th></tr></thead>
              <tbody>{COMPARE_KEYS.map(k => {
                const c = data.comparison[k]; const better = isImproved(k, c.baseline, c.optimized)
                return <tr key={k}>
                  <td>{tr(METRICS[k].label)}<span className="u">{tr(METRICS[k].unit)}</span></td>
                  <td className="r">{fmt(c.baseline)}</td><td className="r">{fmt(c.optimized)}</td>
                  <td className="r"><span className={`delta ${better === null ? '' : better ? 'good' : 'bad'}`}>{pct(c.relative_change_percent)}</span></td>
                </tr>
              })}</tbody>
            </table></div>
          </Panel>
          <div className="cols-2">
            <Panel title={tr("Contribution à l’objectif")} sub={tr("Termes pondérés de la fonction à minimiser")}>
              <div className="bars">{(() => { const e = Object.entries(o.objective_components), mx = Math.max(...e.map(x => x[1]), 1e-12)
                return e.map(([k, v]) => <div className="bar-row" key={k}><span>{tr(COMPONENT_LABELS[k] || k)}</span><div className="t"><i style={{ width: `${(v / mx) * 100}%` }} /></div><span className="n">{fmt(v, 3)}</span></div>) })()}</div>
            </Panel>
            <Panel title={tr("Violations de contraintes")} sub={tr("0 = contrainte respectée")}>
              <div className="bars">{Object.entries(o.constraint_violations).map(([k, v]) => <div className="bar-row" key={k}><span>{tr(VIOLATION_LABELS[k] || k)}</span>
                <div className="t"><i style={{ width: v > 0 ? '100%' : '0%', background: 'var(--exposure)' }} /></div>
                <span className="n">{v === 0 ? <span className="pill ok" style={{ padding: '1px 8px' }}>OK</span> : fmt(v)}</span></div>)}</div>
            </Panel>
          </div>
          <Panel title={tr("Indicateurs de la configuration retenue")}><Tiles metrics={o.metrics} /></Panel>
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>{data.model_scope.note} {data.model_scope.sar} {data.model_scope.membrane}</p>
        </>}
      </div>
    </div>
  </>
}
