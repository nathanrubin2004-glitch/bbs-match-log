const HEADERS = ['Big Name','Little Name','Date','Duration (min)','Meeting Type','Notes']

function esc(val) {
  if (val == null) return ''
  const s = String(val)
  return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g,'""')}"` : s
}

export function exportCsv(logs) {
  const rows = [
    HEADERS.join(','),
    ...logs.map(l => [
      esc(l.profiles?.full_name), esc(l.littles?.full_name), esc(l.date),
      esc(l.duration_minutes === 181 ? '180+' : l.duration_minutes),
      esc(l.meeting_type), esc(l.notes),
    ].join(',')),
  ]
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = `bbbs-logs-${new Date().toISOString().slice(0,10)}.csv`
  a.style.display = 'none'
  document.body.appendChild(a); a.click(); document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
