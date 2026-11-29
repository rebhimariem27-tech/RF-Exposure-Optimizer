import { NumberField } from './Field'
import { tr } from '../lib/i18n'

export default function LimitsFields({ limits, onChange }) {
  const set = (k) => (v) => onChange({ ...limits, [k]: v })
  return <div className="fields">
    <NumberField label={tr("SAR maximal")} unit="W/kg" value={limits.sar_limit_w_kg} min={0.0001} step="0.1" onChange={set('sar_limit_w_kg')} />
    <NumberField label={tr("Élévation de température maximale")} unit="K" value={limits.delta_t_limit_k} min={0.0001} step="0.1" onChange={set('delta_t_limit_k')} />
    <NumberField label={tr("Débit minimal")} unit="Mbit/s" value={limits.minimum_bitrate_mbps} min={0.1} step="10" onChange={set('minimum_bitrate_mbps')} />
    <NumberField label={tr("SINR minimal")} unit="dB" value={limits.minimum_sinr_db} step="1" onChange={set('minimum_sinr_db')} />
  </div>
}
