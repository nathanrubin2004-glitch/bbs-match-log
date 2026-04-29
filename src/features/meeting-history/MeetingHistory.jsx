const TYPE_COLORS = {
  'In-Person':         'bg-bbbs-blue-light text-bbbs-blue',
  'Outing / Activity': 'bg-bbbs-orange-light text-bbbs-orange',
  'Virtual':           'bg-bbbs-blue-light text-bbbs-blue',
  'School Visit':      'bg-green-100 text-green-800',
  'Community Event':   'bg-purple-100 text-purple-800',
}
function fmt(minutes) {
  if (minutes === 181) return '180+ min'
  const h = Math.floor(minutes / 60), m = minutes % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}
function fmtDate(s) {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })
}

export default function MeetingHistory({ logs = [] }) {
  if (!logs.length) return (
    <div className="text-center py-12 text-gray-500 text-sm">No meeting logs yet. Submit your first one above!</div>
  )
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>{['Date','Little','Duration','Type','Notes'].map(h => (
            <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-3 py-2 border-b-2 border-gray-200">{h}</th>
          ))}</tr>
        </thead>
        <tbody>
          {logs.map(log => (
            <tr key={log.id} className="hover:bg-bbbs-blue-light/50 transition-colors">
              <td className="px-3 py-3 text-sm text-gray-600 border-b border-gray-100 whitespace-nowrap">{fmtDate(log.date)}</td>
              <td className="px-3 py-3 text-sm font-semibold border-b border-gray-100">{log.littles?.full_name ?? '—'}</td>
              <td className="px-3 py-3 text-sm border-b border-gray-100 whitespace-nowrap">{fmt(log.duration_minutes)}</td>
              <td className="px-3 py-3 border-b border-gray-100">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[log.meeting_type] ?? 'bg-gray-100 text-gray-600'}`}>
                  {log.meeting_type}
                </span>
              </td>
              <td className="px-3 py-3 text-sm text-gray-500 border-b border-gray-100 max-w-xs">
                <span className="block truncate">{log.notes ? log.notes.slice(0,80) + (log.notes.length > 80 ? '…' : '') : '—'}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
