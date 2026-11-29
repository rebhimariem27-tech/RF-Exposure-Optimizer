const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const I = (d) => (props) => <svg {...base} {...props}>{d}</svg>

export const IconHome = I(<><path d="M4 11l8-7 8 7" /><path d="M6 10v9h12v-9" /></>)
export const IconPulse = I(<path d="M3 12h4l2.5-7 5 14 2.5-7H21" />)
export const IconTarget = I(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></>)
export const IconGrid = I(<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>)
export const IconAntenna = I(<><path d="M12 12v9" /><path d="M8.5 21h7" /><circle cx="12" cy="10" r="1.6" /><path d="M7.5 5.5a6.4 6.4 0 000 9M16.5 5.5a6.4 6.4 0 010 9" /></>)
export const IconClock = I(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)
export const IconDownload = I(<><path d="M12 4v11" /><path d="M7.5 11l4.5 4.5 4.5-4.5" /><path d="M5 20h14" /></>)
export const IconAlert = I(<><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17.2v.1" /></>)
export const IconInfo = I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.1" /></>)
export const IconPlay = I(<path d="M7 5l12 7-12 7z" fill="currentColor" />)
export const IconLayers = I(<><path d="M12 4l9 5-9 5-9-5z" /><path d="M3 14l9 5 9-5" /></>)
export const IconBolt = I(<path d="M13 3L5 13h6l-1 8 8-10h-6z" />)

export function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="9" fill="#17202a" stroke="#2a3643" />
      <path d="M6 20c3.2-10 6.4-10 9.6 0s6.4 10 9.6 0 3-6 3-6" fill="none" stroke="#e4472b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6 24h22" stroke="#4b5a6a" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="1 3.2" />
    </svg>
  )
}
