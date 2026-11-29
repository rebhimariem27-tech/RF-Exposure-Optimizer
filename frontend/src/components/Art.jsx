// Petites illustrations pour les états vides et les cartes d'accueil.
export default function Art({ kind = 'chart', className = 'art' }) {
  const wave = (y, a, ph) => Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${i * 4},${(y + a * Math.sin(i / 3.2 + ph)).toFixed(1)}`).join('')
  if (kind === 'runs') return (
    <svg className={className} viewBox="0 0 160 100" fill="none" aria-hidden="true">
      {[18, 38, 58, 78].map((y, i) => <g key={y}><rect className="st" x="18" y={y} width="124" height="14" rx="5" strokeDasharray={i ? '3 4' : '0'} /><circle cx="29" cy={y + 7} r="3" fill="var(--exposure)" opacity={1 - i * .22} /><rect x="40" y={y + 5} width={60 - i * 9} height="4" rx="2" fill="var(--line-strong)" /></g>)}
    </svg>)
  if (kind === 'grid') return (
    <svg className={className} viewBox="0 0 160 100" fill="none" aria-hidden="true">
      {[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4, 5].map(c => <rect key={`${r}${c}`} x={14 + c * 24} y={10 + r * 21} width="20" height="17" rx="4" fill="var(--exposure)" opacity={0.08 + (r + c) * 0.055} />))}
    </svg>)
  if (kind === 'pso') return (
    <svg className={className} viewBox="0 0 160 100" fill="none" aria-hidden="true">
      <circle cx="108" cy="42" r="26" stroke="var(--flow)" strokeOpacity=".25" /><circle cx="108" cy="42" r="14" stroke="var(--flow)" strokeOpacity=".4" />
      {[[30, 70], [52, 24], [70, 78], [88, 22], [128, 70], [96, 56], [118, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.4" fill="var(--ink)" opacity=".75" />)}
      <circle cx="108" cy="42" r="5" fill="var(--exposure)" />
    </svg>)
  if (kind === 'wave') return (
    <svg className={className} viewBox="0 0 160 100" fill="none" aria-hidden="true">
      {[0, 1, 2].map(i => <path key={i} d={wave(50, 26 - i * 7, i * .8)} stroke={i === 1 ? 'var(--exposure)' : 'var(--line-strong)'} strokeWidth={i === 1 ? 2.2 : 1.4} />)}
    </svg>)
  return ( // chart
    <svg className={className} viewBox="0 0 160 100" fill="none" aria-hidden="true">
      <path className="st" d="M18 14v72h128" strokeLinecap="round" />
      <path d="M22 70C44 68 52 34 76 38s34 22 66-22" stroke="var(--flow)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M22 78C50 74 70 60 92 52s32-4 50-6" stroke="var(--exposure)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 6" />
    </svg>)
}
