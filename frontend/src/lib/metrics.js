import { getLang, locale } from './i18n'
// Définition centrale des indicateurs : libellé, unité, sens d'amélioration.
export const METRICS = {
  sar10g_w_kg:          { label: 'SAR 10 g (proxy)',          short: 'SAR',       unit: 'W/kg', better: 'lower',  limit: 'sar_limit_w_kg' },
  delta_t_max_k:        { label: 'Élévation de température',  short: 'ΔT',        unit: 'K',    better: 'lower',  limit: 'delta_t_limit_k' },
  delta_vm_abs_v:       { label: 'Potentiel membranaire (proxy)', short: 'ΔVm',   unit: 'V',    better: 'lower' },
  bitrate_mbps:         { label: 'Débit',                     short: 'Débit',     unit: 'Mbit/s', better: 'higher', limit: 'minimum_bitrate_mbps' },
  sinr_db:              { label: 'SINR',                      short: 'SINR',      unit: 'dB',   better: 'higher', limit: 'minimum_sinr_db' },
  energy_consumption_j: { label: 'Énergie consommée',         short: 'Énergie',   unit: 'J',    better: 'lower' },
  infrastructure_cost:  { label: 'Coût d’infrastructure',     short: 'Coût',      unit: 'u.',   better: 'lower' },
}

export const COMPONENT_LABELS = {
  sar: 'SAR', temperature: 'Température', membrane: 'Membrane',
  energy: 'Énergie', qos: 'Qualité de service', cost: 'Coût',
}
export const VIOLATION_LABELS = {
  sar: 'SAR', temperature: 'Température', bitrate: 'Débit', sinr: 'SINR',
}

const nf = (digits) => new Intl.NumberFormat(locale(), { maximumFractionDigits: digits })

// Formatage lisible pour des valeurs allant de 1e-8 à 1e5.
export function fmt(value, digits = 3) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  const v = Number(value)
  if (v === 0) return '0'
  const abs = Math.abs(v)
  if (abs < 1e-3) {
    const [m, e] = v.toExponential(2).split('e')
    const sup = String(Number(e)).replace('-', '−').split('').map(c => ({ '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','−':'⁻' }[c] || c)).join('')
    return `${getLang() === 'fr' ? m.replace('.', ',') : m} × 10${sup}`
  }
  if (abs >= 1000) return nf(0).format(v)
  if (abs >= 100) return nf(1).format(v)
  return nf(digits).format(v)
}

export const pct = (v) => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(Math.abs(v))} %`)

export function isImproved(key, before, after) {
  const m = METRICS[key]
  if (!m || before === after) return null
  return m.better === 'lower' ? after < before : after > before
}

export function downloadFile(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function metricsToCsv(rows) {
  const keys = Object.keys(METRICS)
  const head = ['run', ...keys].join(';')
  const body = rows.map(r => [r.name, ...keys.map(k => r.metrics?.[k] ?? '')].join(';'))
  return [head, ...body].join('\n')
}
