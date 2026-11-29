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
import { tr } from '../lib/i18n'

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
      toast(tr('Simulation terminée'), { detail: tr('{p} W · {n} antennes', { p: result.design.tx_power_w, n: result.design.n_antennas }) })
      runs.add({ kind: 'simulation', title: tr('{p} W · {n} antennes · {d} m', { p: result.design.tx_power_w, n: result.design.n_antennas, d: result.scenario.distance_m }), metrics: result.metrics, result })
    } catch (e) { setError(e.message); toast(tr('Simulation impossible'), { kind: 'bad', detail: tr('Voir le message dans la page') }) } finally { setBusy(false) }
  }
  useEffect(() => { if (!data && !started.current) { started.current = true; run() } }, []) // eslint-disable-line

  const applyPreset = (name) => {
    const p = PRESETS[name]
    const d = { txPower: p.txPower, antennas: p.antennas }, s = { ...scenario, distance: p.distance }
    setDesign(d); setScenario(s); run(d, s)
  }
  const verdict = data ? checkFeasible(data.metrics, limitsPayload(limits)) : null

  return <>
    <PageHead title={tr("Simulation d’un scénario")}
      actions={data && <button className="btn ghost small" onClick={() => { downloadFile('simulation.json', JSON.stringify(data, null, 2)); toast(tr('Export téléchargé'), { detail: 'simulation.json' }) }}><IconDownload />{tr("Exporter")}</button>}>
      {tr('Évaluez une configuration de station : exposition, élévation de température, qualité de liaison, énergie et coût.')}
    </PageHead>
    <div className="workbench">
      <aside className="stack">
        <Panel title={tr("Configuration")} actions={<button className="btn ghost small" onClick={() => { setDesign({ txPower: 21, antennas: 8 }); setScenario(DEFAULT_SCENARIO); setLimits(DEFAULT_LIMITS); toast(tr('Valeurs par défaut rétablies')) }}>{tr("Réinitialiser")}</button>}>
          <div className="fields">
            <div className="field"><div className="lab">{tr("Scénarios types")}</div>
              <div className="chips">{Object.keys(PRESETS).map(n => <button key={n} className="chip" type="button" onClick={() => applyPreset(n)}>{tr(n)}</button>)}</div></div>
            <NumberField label={tr("Puissance d’émission")} unit="W" value={design.txPower} min={0.01} max={1000} sliderMax={50} step="0.5" slider onChange={v => setDesign({ ...design, txPower: v })} />
            <Segmented label={tr("Nombre d’antennes")} options={[2, 4, 8, 16]} value={design.antennas} onChange={v => setDesign({ ...design, antennas: v })} />
            <div className="form-sep" /><div className="form-title">{tr("Liaison radio")}</div>
            <NumberField label={tr("Fréquence")} unit="GHz" value={scenario.frequency} min={0.1} max={6} step="0.1" slider onChange={v => setScenario({ ...scenario, frequency: v })} />
            <NumberField label={tr("Distance")} unit="m" value={scenario.distance} min={0.1} step="1" onChange={v => setScenario({ ...scenario, distance: v })} />
            <NumberField label={tr("Bande passante")} unit="MHz" value={scenario.bandwidth} min={0.1} step="10" onChange={v => setScenario({ ...scenario, bandwidth: v })} />
            <NumberField label={tr("Durée d’exposition")} unit="s" value={scenario.duration} min={0.1} step="10" onChange={v => setScenario({ ...scenario, duration: v })} />
            <button className="btn" disabled={busy || invalid} onClick={() => run()}>{busy ? <Busy /> : <IconPlay />}{busy ? tr('Calcul en cours') : tr('Lancer la simulation')}</button>
          </div>
        </Panel>
        <Panel title={tr("Limites de référence")} sub={tr("Utilisées pour les marges, ici et dans les autres pages.")}>
          <LimitsFields limits={limits} onChange={setLimits} />
        </Panel>
      </aside>
      <div className="stack">
        {error && <Notice kind="error"><b>{tr("Simulation impossible.")}</b> {error}</Notice>}
        {!data && !error && <Empty art="chart" title={tr("Aucun résultat")}>{tr("Lancez une simulation pour voir les marges par rapport aux limites.")}</Empty>}
        {data && <>
          <Panel title={tr("Marge par rapport aux contraintes")}
            sub={tr('{p} W · {n} antennes · {f} GHz · {d} m', { p: data.design.tx_power_w, n: data.design.n_antennas, f: (data.scenario.frequency_hz / 1e9).toFixed(2), d: data.scenario.distance_m })}
            actions={<span className={`pill ${verdict.feasible ? 'ok' : 'bad'}`}>{verdict.feasible ? tr('Contraintes respectées') : tr('Contrainte violée')}</span>}>
            <ConstraintGauges metrics={data.metrics} limits={limitsPayload(limits)} />
          </Panel>
          <Panel title={tr("Indicateurs détaillés")}><Tiles metrics={data.metrics} /></Panel>
          <Panel title={tr("Hypothèses du modèle")}>
            <div className="scope">
              <div><b>{tr("Exposition")}</b><span>{data.model_scope.exposure_model}</span></div>
              <div><b>{tr("Propagation")}</b><span>{data.model_scope.propagation_model}</span></div>
              <div><b>{tr("Thermique")}</b><span>{data.model_scope.thermal_model}</span></div>
              <div><b>{tr("Membrane")}</b><span>{data.model_scope.membrane_model}</span></div>
            </div>
          </Panel>
        </>}
      </div>
    </div>
  </>
}
