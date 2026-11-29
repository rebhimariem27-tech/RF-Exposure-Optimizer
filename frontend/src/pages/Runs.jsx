import { downloadFile, metricsToCsv, fmt } from '../lib/metrics'
import { Empty, PageHead, Panel } from '../components/Parts'
import { IconDownload } from '../components/Icons'
import { tr, locale } from '../lib/i18n'

const when = (iso) => new Date(iso).toLocaleString(locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function Runs({ runs: { runs, clear } }) {
  return <>
    <PageHead title={tr("Exécutions")}
      actions={runs.length > 0 && <>
        <button className="btn ghost small" onClick={() => downloadFile('executions.csv', metricsToCsv(runs.map(r => ({ name: `${r.kind} · ${r.title}`, metrics: r.metrics }))), 'text/csv')}><IconDownload />{tr("CSV")}</button>
        <button className="btn ghost small" onClick={() => downloadFile('executions.json', JSON.stringify(runs, null, 2))}><IconDownload />{tr("JSON")}</button>
        <button className="btn ghost small" onClick={clear}>{tr("Vider")}</button></>}>
      {tr('Les 30 dernières simulations et optimisations, conservées dans ce navigateur.')}
    </PageHead>
    {runs.length === 0
      ? <Empty art="runs" title={tr("Aucune exécution pour l’instant")}>{tr("Les simulations et optimisations que vous lancez sont listées ici.")}</Empty>
      : <Panel><div className="table-wrap"><table>
        <thead><tr><th>{tr("Date")}</th><th>{tr("Type")}</th><th>{tr("Configuration")}</th><th className="r">{tr("SAR (W/kg)")}</th><th className="r">{tr("Débit (Mbit/s)")}</th><th className="r">{tr("Énergie (J)")}</th></tr></thead>
        <tbody>{runs.map(r => <tr key={r.id}>
          <td>{when(r.at)}</td>
          <td><span className={`pill ${r.kind === 'optimization' ? 'ok' : ''}`}>{r.kind === 'optimization' ? tr('Optimisation') : tr('Simulation')}</span></td>
          <td>{r.title}</td>
          <td className="r">{fmt(r.metrics.sar10g_w_kg)}</td><td className="r">{fmt(r.metrics.bitrate_mbps)}</td><td className="r">{fmt(r.metrics.energy_consumption_j)}</td>
        </tr>)}</tbody></table></div></Panel>}
  </>
}
