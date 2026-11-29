export const DEFAULT_LIMITS = { sar_limit_w_kg: 2, delta_t_limit_k: 2, minimum_bitrate_mbps: 100, minimum_sinr_db: 5 }
export const DEFAULT_SCENARIO = { frequency: 2.5, distance: 50, bandwidth: 100, duration: 360 }

export const scenarioPayload = (s) => ({
  frequency_hz: Number(s.frequency) * 1e9,
  distance_m: Number(s.distance),
  bandwidth_hz: Number(s.bandwidth) * 1e6,
  operation_duration_s: Number(s.duration),
})
export const limitsPayload = (l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, Number(v)]))

export const SCENARIO_RULES = { frequency: [0.1, 6], distance: [0.1], bandwidth: [0.1], duration: [0.1] }
export const LIMIT_RULES = { sar_limit_w_kg: [0.0001], delta_t_limit_k: [0.0001], minimum_bitrate_mbps: [0.1] }

export function checkFeasible(metrics, limits) {
  const v = {
    sar: Math.max(0, metrics.sar10g_w_kg - limits.sar_limit_w_kg),
    temperature: Math.max(0, metrics.delta_t_max_k - limits.delta_t_limit_k),
    bitrate: Math.max(0, limits.minimum_bitrate_mbps - metrics.bitrate_mbps),
    sinr: Math.max(0, limits.minimum_sinr_db - metrics.sinr_db),
  }
  return { feasible: Object.values(v).every(x => x === 0), violations: v }
}
