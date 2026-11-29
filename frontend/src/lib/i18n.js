import { useSyncExternalStore } from 'react'
import { EN } from './en'

// Le français est la langue source : t('Texte français') renvoie la traduction anglaise si besoin.
const initial = () => {
  try { const s = localStorage.getItem('rfo:lang'); if (s === 'fr' || s === 'en') return s } catch { /* ignore */ }
  return (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'
}
let lang = initial()
const listeners = new Set()
if (typeof document !== 'undefined') document.documentElement.lang = lang

export const getLang = () => lang
export const locale = () => (lang === 'fr' ? 'fr-FR' : 'en-US')
export function setLang(l) {
  if (l === lang) return
  lang = l
  try { localStorage.setItem('rfo:lang', l) } catch { /* ignore */ }
  document.documentElement.lang = l
  listeners.forEach(f => f())
}
export const useLang = () => useSyncExternalStore(
  (f) => { listeners.add(f); return () => listeners.delete(f) }, getLang)

export function tr(s, vars) {
  let out = lang === 'en' ? (EN[s] ?? s) : s
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`))
  return out
}
