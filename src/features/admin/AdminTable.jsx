const TYPE_COLORS = {
  'In-Person':'bg-bbbs-blue-light text-bbbs-blue','Outing / Activity':'bg-bbbs-orange-light text-bbbs-orange',
  'Virtual':'bg-bbbs-blue-light text-bbbs-blue','School Visit':'bg-green-100 text-green-800','Community Event':'bg-purple-100 text-purple-800',
}
const AV_COLORS = ['bg-bbbs-blue','bg-cyan-600','bg-violet-600','bg-emerald-600','bg-bbbs-orange']
function initials(n='') { return n.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase() }
function fmt(m) { if(m===181)return'180+ min'; const h=Math.floor(m/60),r=m%60; if(!h)return`${r} min`; if(!r)return`${h}h`; return`${h}h ${r}m` }
function fmtDate(s) { return new Date(s+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) }

export default function AdminTable({ logs, loading, totalCount, page, pageSize, onPageChange, onExport, onResolve, showResolved, onToggleResolved }) {
  const totalPages = Math.ceil(totalCount / pageSize)
  const start = (page-1)*pageSize+1, end = Math.min(page*pageSize, totalCount)
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_,i) => i+1)

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h2 className="text-base font-bold text-gray-800">Meeting Logs</h2>
        <div className="flex items-center gap-3">
          <button onClick={onToggleResolved}
            className={`text-xs font-semibold px-3 py-1 rounded-full border transition-colors ${
              showResolved
                ? 'bg-green-100 border-green-300 text-green-700 hover:bg-green-200'
                : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200'
            }`}>
            {showResolved ? '← Show Unresolved' : 'Show Resolved'}
          </button>
          <span className="bg-gray-100 text-gray-600 text-xs rounded-full px-3 py-1">{totalCount} entries</span>
          <button onClick={onExport}
            className="border border-gray-200 hover:border-bbbs-blue text-gray-600 hover:text-bbbs-blue font-semibold px-4 py-1.5 rounded-lg text-sm transition-colors flex items-center gap-1.5">
            ↓ Export CSV
          </button>
        </div>
      </div>
      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">Loading…</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="w-10 px-5 py-3" />
                {['Big (Volunteer)','Little','Date ↓','Duration','Type','Notes'].map(h => (
                  <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log,i) => (
                <tr key={log.id} className="hover:bg-bbbs-blue-light/40 transition-colors border-b border-gray-100 last:border-0">
                  <td className="pl-5 pr-2 py-3">
                    {!showResolved && (
                      <button
                        onClick={() => onResolve(log.id)}
                        className="w-5 h-5 rounded-full border-2 border-gray-300 hover:bg-gray-200 hover:border-gray-400 transition-colors flex-shrink-0"
                        title="Mark as resolved"
                      />
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${AV_COLORS[i%AV_COLORS.length]}`}>
                        {initials(log.profiles?.full_name)}
                      </div>
                      <span className="text-sm font-semibold">{log.profiles?.full_name ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm font-semibold">{log.littles?.full_name ?? '—'}</td>
                  <td className="px-5 py-3 text-sm text-gray-600 whitespace-nowrap">{fmtDate(log.date)}</td>
                  <td className="px-5 py-3 text-sm whitespace-nowrap">{fmt(log.duration_minutes)}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[log.meeting_type]??'bg-gray-100 text-gray-600'}`}>
                      {log.meeting_type}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500 max-w-[220px]">
                    <span className="block truncate">{log.notes?(log.notes.length>60?log.notes.slice(0,60)+'…':log.notes):'—'}</span>
                  </td>
                </tr>
              ))}
              {!logs.length && (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-400 text-sm">No logs match the current filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {totalCount > 0 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-200 bg-gray-50">
          <span className="text-xs text-gray-500">Showing {start}–{end} of {totalCount} entries</span>
          <div className="flex gap-1.5">
            <button onClick={() => onPageChange(page-1)} disabled={page===1}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 bg-white text-sm text-gray-600 disabled:opacity-40 hover:border-bbbs-blue hover:text-bbbs-blue transition-colors">‹</button>
            {pages.map(n => (
              <button key={n} onClick={() => onPageChange(n)}
                className={`w-8 h-8 flex items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                  page===n ? 'bg-bbbs-blue border-bbbs-blue text-white' : 'bg-white border-gray-200 text-gray-600 hover:border-bbbs-blue hover:text-bbbs-blue'
                }`}>{n}</button>
            ))}
            {totalPages > 5 && <span className="w-8 h-8 flex items-center justify-center text-sm text-gray-400">…</span>}
            <button onClick={() => onPageChange(page+1)} disabled={page===totalPages}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 bg-white text-sm text-gray-600 disabled:opacity-40 hover:border-bbbs-blue hover:text-bbbs-blue transition-colors">›</button>
          </div>
        </div>
      )}
    </div>
  )
}
