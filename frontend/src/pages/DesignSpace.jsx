import { useMemo, useRef, useState } from 'react'
import { runSimulation } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { DEFAULT_LIMITS, DEFAULT_SCENARIO, scenarioPayload, limitsPayload, checkFeasible } from '../lib/shared'
import { METRICS, VIOLATION_LABELS, fmt } from '../lib/metrics'
import { NumberField } from '../components/Field'
import Heatmap, { rampCss } from '../components/Heatmap'
import { Busy, Empty, Notice, PageHead, Panel, Tiles } from '../components/Parts'
import { IconGrid } from '../components/Icons'
import { useToast } from '../components/Toast'

const ANTENNAS = [2, 4, 8, 16]
const VIEWS = {
  sar10g_w_kg: { scale: 'log', ramp: 'exposure', hint: 'plus foncé = plus d’exposition', digits: 2 },
  delta_t_max_k: { scale: 'log', ramp: 'exposure', hint: 'plus foncé = plus d’échauffement', digits: 2 },
  bitrate_mbps: { scale: 'lin', ramp: 'flow', hint: 'plus foncé = plus de débit', digits: 0 },
  sinr_db: { scale: 'lin', ramp: 'flow', hint: 'plus foncé = meilleur SINR', digits: 1 },
  energy_consumption_j: { scale: 'lin', ramp: 'ink', hint: 'plus foncé = plus d’énergie', digits: 0 },
  infrastructure_cost: { scale: 'lin', ramp: 'ink', hint: 'plus foncé = plus cher', digits: 0 },
}

export default function DesignSpace({ go }) {
  const [scenario] = usePersistentState('scenario', DEFAULT_SCENARIO)
  const [limits] = usePersistentState('limits', DEFAULT_LIMITS)
  const [range, setRange] = usePersistentState('ds:range', { min: 1, max: 21, steps: 8 })
  const [grid, setGrid] = usePersistentState('ds:grid', null)
  const [metric, setMetric] = useState('sar10g_w_kg')
  const [sel, setSel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(0)
  const [error, setError] = useState('')
  const [lastOpt] = usePersistentState('last:optimization', null)
  const cancel = useRef(false)
  const toast = useToast()

  const steps = Math.round(Number(range.steps))
  const valid = Number(range.min) > 0 && Number(range.max) > Number(range.min) && steps >= 3 && steps <= 14
  const L = limitsPayload(limits)

  async function sweep() {
    setBusy(true); setError(''); setDone(0); setSel(null); cancel.current = false
    const powers = Array.from({ length: steps }, (_, i) => Number((Number(range.min) + (i * (Number(range.max) - Number(range.min))) / (steps - 1)).toFixed(3)))
    const jobs = ANTENNAS.flatMap((n, r) => powers.map((p, c) => ({ n, p, r, c })))
    const out = ANTENNAS.map(() => powers.map(() => null))
    let count = 0
    try {
      for (let i = 0; i < jobs.length; i += 8) {
        if (cancel.current) break
        await Promise.all(jobs.slice(i, i + 8).map(async ({ n, p, r, c }) => {
          try {
            const res = await runSimulation({ design: { tx_power_w: p, n_antennas: n }, scenario: scenarioPayload(scenario) })
            out[r][c] = { metrics: res.metrics }
          } catch (e) {
            if (e.status === 0) throw e
            out[r][c] = { error: e.message }
          }
          setDone(++count)
        }))
      }
      setGrid({ powers, scenario, cells: out, stamp: Date.now() })
      toast('Carte calculée', { detail: `${jobs.length} simulations en quelques secondes` })
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const cells = useMemo(() => grid && grid.cells.map(row => row.map(c => c && c.metrics ? { ...c, ...checkFeasible(c.metrics, L) } : (c || { error: 'Non calculé' }))), [grid, limits]) // eslint-disable-line
  const optimum = useMemo(() => {
    if (!grid || !lastOpt) return null
    const { tx_power_w, n_antennas } = lastOpt.optimization.best_design
    const r = ANTENNAS.indexOf(n_antennas)
    if (r < 0) return null
    const c = grid.powers.reduce((b, p, i) => (Math.abs(p - tx_power_w) < Math.abs(grid.powers[b] - tx_power_w) ? i : b), 0)
    return [r, c]
  }, [grid, lastOpt])

  const view = VIEWS[metric]
  const stale = grid && JSON.stringify(grid.scenario) !== JSON.stringify(scenario)
  const feasibleCount = cells ? cells.flat().filter(c => c.feasible).length : 0
  const total = cells ? cells.flat().length : 0
  const picked = sel && cells ? cells[sel[0]][sel[1]] : null

  return <>
    <PageHead title="Espace de conception"
      actions={<button className="btn" onClick={sweep} disabled={busy || !valid}>{busy ? <Busy /> : <IconGrid />}{busy ? `Calcul ${done}/${ANTENNAS.length * steps}` : grid ? 'Recalculer la carte' : 'Calculer la carte'}</button>}>
      Cartographiez toutes les combinaisons puissance × nombre d’antennes pour voir où se situent les compromis, sans passer par l’optimiseur.
    </PageHead>
    {busy && <div className="progress" style={{ marginBottom: 16 }}><i style={{ width: `${(done / (ANTENNAS.length * steps)) * 100}%` }} /></div>}
    {error && <div style={{ marginBottom: 16 }}><Notice kind="error"><b>Calcul interrompu.</b> {error}</Notice></div>}
    <div className="workbench">
      <aside className="stack">
        <Panel title="Balayage" sub={`Scénario : ${scenario.frequency} GHz · ${scenario.distance} m (modifiable dans Simulation).`}>
          <div className="fields">
            <NumberField label="Puissance minimale" unit="W" value={range.min} min={0.01} step="0.5" onChange={v => setRange({ ...range, min: v })} />
            <NumberField label="Puissance maximale" unit="W" value={range.max} min={0.02} step="0.5" onChange={v => setRange({ ...range, max: v })} />
            <NumberField label="Nombre de pas" hint="3 à 14" value={range.steps} min={3} max={14} step="1" slider onChange={v => setRange({ ...range, steps: v })} />
          </div>
        </Panel>
        {grid && <Panel title="Indicateur affiché">
          <div className="chips" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {Object.keys(VIEWS).map(k => <button key={k} className="chip" style={{ textAlign: 'left', borderRadius: 10 }} aria-pressed={metric === k} onClick={() => setMetric(k)}>{METRICS[k].label}</button>)}
          </div>
        </Panel>}
      </aside>
      <div className="stack">
        {!grid && !busy && <Empty art="grid" title="Aucune carte calculée" action={<button className="btn" onClick={sweep} disabled={!valid}>Calculer la carte</button>}>
          {ANTENNAS.length * steps} simulations seront lancées (environ une seconde).</Empty>}
        {grid && cells && <>
          {stale && <Notice kind="info">Le scénario a changé depuis le dernier calcul. Recalculez la carte pour la mettre à jour.</Notice>}
          <Panel title={METRICS[metric].label} sub={`${feasibleCount} configurations sur ${total} respectent toutes les contraintes.`}
            actions={<span className="hm-legend"><span>{view.hint}</span><span className="hm-ramp" style={{ background: rampCss(view.ramp) }} /></span>}>
            <Heatmap key={grid.stamp} reveal powers={grid.powers} antennas={ANTENNAS} cells={cells} metricKey={metric} scale={view.scale} rampName={view.ramp}
              selected={sel} onSelect={setSel} optimum={optimum} digits={view.digits} />
            <div className="hm-legend" style={{ marginTop: 16, gap: 20 }}>
              <span className="legend-i"><i className="hatch" />Contrainte violée</span>
              {optimum && <span className="legend-i"><i className="opt" />Optimum du dernier PSO</span>}
              <span>Cliquez sur une case pour le détail.</span>
            </div>
          </Panel>
          {picked && picked.metrics && <Panel title={`${ANTENNAS[sel[0]]} antennes · ${fmt(grid.powers[sel[1]], 2)} W`}
            actions={<span className={`pill ${picked.feasible ? 'ok' : 'bad'}`}>{picked.feasible ? 'Contraintes respectées' : `Violé : ${Object.entries(picked.violations).filter(([, v]) => v > 0).map(([k]) => VIOLATION_LABELS[k]).join(', ')}`}</span>}>
            <Tiles metrics={picked.metrics} />
          </Panel>}
          {picked && !picked.metrics && <Notice kind="error"><b>Cette configuration ne peut pas être simulée.</b> {picked.error}</Notice>}
        </>}
      </div>
    </div>
  </>
}
