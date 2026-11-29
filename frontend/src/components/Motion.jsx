import { useCountUp } from '../lib/motion'
import { fmt } from '../lib/metrics'

// Nombre qui « monte » jusqu'à sa valeur. Les très petites valeurs (notation scientifique) restent statiques.
export function AnimatedNumber({ value, format = fmt, digits }) {
  const animate = Math.abs(value) >= 1
  const v = useCountUp(value, { enabled: animate })
  return <>{format(animate ? v : value, digits)}</>
}
