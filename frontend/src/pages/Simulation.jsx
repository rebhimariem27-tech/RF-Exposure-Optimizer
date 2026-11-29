import { useEffect, useRef, useState } from 'react'
import { runSimulation } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { DEFAULT_LIMITS, DEFAULT_SCENARIO, SCENARIO_RULES, LIMIT_RULES, scenarioPayload, limitsPayload, checkFeasible } from '../lib/shared'
import { downloadFile } from '../lib/metrics'
import { NumberField, Segmented, hasErrors } from '../components/Field'
import LimitsFields from '../components/LimitsFields'
import { Busy, ConstraintGauges, Empty, Notice, PageHead, Panel, Tiles } from '../components/Parts'
import { IconDownload, IconPlay } from '../components/Icons'
import { useToast } from '../components/Toast'

const PRESETS = {
  'Référence': { txPower: 21, antennas: 8, distance: 50 },
  'Économe': { txPower: 4, antennas: 4, distance: 50 },
  'Rapproché': { txPower: 21, antennas: 16, distance: 20 },
  'Longue portée': { txPower: 21, antennas: 8, distance: 200 },
}

export default function Simulation({ runs }) {
  const [design, setDesign] = usePersistentState('sim:design', { txPower: 21, antennas: 8 })
  const [scenario, setScenario] = usePersistentState('scenario', DEFAULT_SCENARIO)
  const [limits, setLimits] = usePersistentState('limits', DEFAULT_LIMITS)
  const [data, setData] = usePersistentState('last:simulation', null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const started = useRef(false)
  const toast = useToast()

  const invalid = hasErrors(scenario, SCENARIO_RULES) || hasErrors(design, { txPower: [0.01, 1000] }) || hasErrors(limits, LIMIT_RULES)

  async function run(d = design, s = scenario) {
    setBusy(true); setError('')
    try {
      const result = await runSimulation({
        design: { tx_power_w: Number(d.txPower), n_antennas: Number(d.antennas) },
        scenario: scenarioPayload(s),
      })
      setData(result)
      toast('Simulation terminée', { detail: `${result.design.tx_power_w} W · ${result.design.n_antennas} antennes` })
      runs.add({ kind: 'simulation', title: `${result.design.tx_power_w} W · ${result.design.n_antennas} antennes · ${result.scenario.distance_m} m`, metrics: result.metrics, result })
    } catch (e) { setError(e.message); toast('Simulation impossible', { kind: 'bad', detail: 'Voir le message dans la page' }) } finally { setBusy(false) }
  }
  useEffect(() => { if (!data && !started.current) { started.current = true; run() } }, []) // eslint-disable-line

  const applyPreset = (name) => {
    const p = PRESETS[name]
    const d = { txPower: p.txPower, antennas: p.antennas }, s = { ...scenario, distance: p.distance }
    setDesign(d); setScenario(s); run(d, s)
  }
  const verdict = data ? checkFeasible(data.metrics, limitsPayload(limits)) : null

  return <>
    <PageHead title="Simulation d’un scénario"
      actions={data && <button className="btn ghost small" onClick={() => { downloadFile('simulation.json', JSON.stringify(data, null, 2)); toast('Export téléchargé', { detail: 'simulation.json' }) }}><IconDownload />Exporter</button>}>
      Évaluez une configuration de station : exposition, élévation de température, qualité de liaison, énergie et coût.
    </PageHead>
    <div className="workbench">
      <aside className="stack">
        <Panel title="Configuration" actions={<button className="btn ghost small" onClick={() => { setDesign({ txPower: 21, antennas: 8 }); setScenario(DEFAULT_SCENARIO); setLimits(DEFAULT_LIMITS); toast('Valeurs par défaut rétablies') }}>Réinitialiser</button>}>
          <div className="fields">
            <div className="field"><div className="lab">Scénarios types</div>
              <div className="chips">{Object.keys(PRESETS).map(n => <button key={n} className="chip" type="button" onClick={() => applyPreset(n)}>{n}</button>)}</div></div>
            <NumberField label="Puissance d’émission" unit="W" value={design.txPower} min={0.01} max={1000} sliderMax={50} step="0.5" slider onChange={v => setDesign({ ...design, txPower: v })} />
            <Segmented label="Nombre d’antennes" options={[2, 4, 8, 16]} value={design.antennas} onChange={v => setDesign({ ...design, antennas: v })} />
            <div className="form-sep" /><div className="form-title">Liaison radio</div>
            <NumberField label="Fréquence" unit="GHz" value={scenario.frequency} min={0.1} max={6} step="0.1" slider onChange={v => setScenario({ ...scenario, frequency: v })} />
            <NumberField label="Distance" unit="m" value={scenario.distance} min={0.1} step="1" onChange={v => setScenario({ ...scenario, distance: v })} />
            <NumberField label="Bande passante" unit="MHz" value={scenario.bandwidth} min={0.1} step="10" onChange={v => setScenario({ ...scenario, bandwidth: v })} />
            <NumberField label="Durée d’exposition" unit="s" value={scenario.duration} min={0.1} step="10" onChange={v => setScenario({ ...scenario, duration: v })} />
            <button className="btn" disabled={busy || invalid} onClick={() => run()}>{busy ? <Busy /> : <IconPlay />}{busy ? 'Calcul en cours' : 'Lancer la simulation'}</button>
          </div>
        </Panel>
        <Panel title="Limites de référence" sub="Utilisées pour les marges, ici et dans les autres pages.">
          <LimitsFields limits={limits} onChange={setLimits} />
        </Panel>
      </aside>
      <div className="stack">
        {error && <Notice kind="error"><b>Simulation impossible.</b> {error}</Notice>}
        {!data && !error && <Empty art="chart" title="Aucun résultat">Lancez une simulation pour voir les marges par rapport aux limites.</Empty>}
        {data && <>
          <Panel title="Marge par rapport aux contraintes"
            sub={`${data.design.tx_power_w} W · ${data.design.n_antennas} antennes · ${(data.scenario.frequency_hz / 1e9).toFixed(2)} GHz · ${data.scenario.distance_m} m`}
            actions={<span className={`pill ${verdict.feasible ? 'ok' : 'bad'}`}>{verdict.feasible ? 'Contraintes respectées' : 'Contrainte violée'}</span>}>
            <ConstraintGauges metrics={data.metrics} limits={limitsPayload(limits)} />
          </Panel>
          <Panel title="Indicateurs détaillés"><Tiles metrics={data.metrics} /></Panel>
          <Panel title="Hypothèses du modèle">
            <div className="scope">
              <div><b>Exposition</b><span>{data.model_scope.exposure_model}</span></div>
              <div><b>Propagation</b><span>{data.model_scope.propagation_model}</span></div>
              <div><b>Thermique</b><span>{data.model_scope.thermal_model}</span></div>
              <div><b>Membrane</b><span>{data.model_scope.membrane_model}</span></div>
            </div>
          </Panel>
        </>}
      </div>
    </div>
  </>
}
