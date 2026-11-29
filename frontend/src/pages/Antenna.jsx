import { useEffect, useState } from 'react'
import { analyzeAntenna } from '../lib/api'
import { usePersistentState } from '../lib/hooks'
import { fmt } from '../lib/metrics'
import { NumberField, Segmented } from '../components/Field'
import { PolarPattern } from '../components/Charts'
import { Notice, PageHead, Panel } from '../components/Parts'

export default function Antenna() {
  const [f, setF] = usePersistentState('ant:form', { frequency: 2.5, count: 8, gain: 8, steering: 20 })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const ok = Number(f.frequency) > 0 && Number(f.steering) >= -90 && Number(f.steering) <= 90 && f.gain !== ''
    if (!ok) return
    const t = setTimeout(() => {
      analyzeAntenna({ frequency_ghz: Number(f.frequency), antenna_count: Number(f.count), element_gain_dbi: Number(f.gain), steering_angle_deg: Number(f.steering) })
        .then(r => { setData(r); setError('') }).catch(e => setError(e.message))
    }, 120)
    return () => clearTimeout(t)
  }, [f])

  const r = data?.antenna_results
  return <>
    <PageHead title="Réseau d’antennes">
      Diagramme de rayonnement d’un réseau linéaire uniforme et effet du pointage du faisceau. Le diagramme se met à jour en direct.
    </PageHead>
    <div className="workbench">
      <aside><Panel title="Paramètres"><div className="fields">
        <NumberField label="Fréquence" unit="GHz" value={f.frequency} min={0.1} max={6} step="0.1" slider onChange={v => setF({ ...f, frequency: v })} />
        <Segmented label="Nombre d’antennes" options={[2, 4, 8, 16, 32]} value={f.count} onChange={v => setF({ ...f, count: v })} />
        <NumberField label="Gain d’un élément" unit="dBi" value={f.gain} min={-10} max={20} step="0.5" onChange={v => setF({ ...f, gain: v })} />
        <NumberField label="Angle de pointage" unit="°" value={f.steering} min={-90} max={90} step="1" slider onChange={v => setF({ ...f, steering: v })} />
      </div></Panel></aside>
      <div className="stack">
        {error && <Notice kind="error"><b>Analyse impossible.</b> {error}</Notice>}
        {r && <>
          <Panel title="Diagramme de rayonnement" sub="Champ normalisé en dB, plan horizontal, 0° = direction perpendiculaire au réseau.">
            <PolarPattern theta={r.theta_deg} db={r.array_factor_db} steering={r.steering_angle_deg} />
          </Panel>
          <div className="tiles five">
            <div className="tile accent"><span className="k">Directivité du réseau</span><span className="v">{fmt(r.array_factor_directivity_dbi, 2)}</span><span className="u">dBi</span></div>
            <div className="tile"><span className="k">Gain estimé</span><span className="v">{fmt(r.ideal_gain_estimate_dbi, 2)}</span><span className="u">dBi</span></div>
            <div className="tile"><span className="k">Ouverture</span><span className="v">{fmt(r.aperture_m, 3)}</span><span className="u">m</span></div>
            <div className="tile"><span className="k">Longueur d’onde</span><span className="v">{fmt(r.wavelength_m * 100, 2)}</span><span className="u">cm</span></div>
            <div className="tile"><span className="k">Espacement</span><span className="v">{fmt(r.element_spacing_m * 100, 2)}</span><span className="u">cm</span></div>
          </div>
          <Notice kind="info"><b>Hypothèses :</b> réseau linéaire uniforme, éléments identiques et idéaux, sans couplage mutuel, puissance d’excitation totale constante, directivité calculée avec des éléments isotropes.</Notice>
        </>}
      </div>
    </div>
  </>
}
