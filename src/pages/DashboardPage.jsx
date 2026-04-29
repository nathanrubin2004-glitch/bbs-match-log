import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import Navbar from '../components/Navbar'
import LogForm from '../features/log-form/LogForm'
import MeetingHistory from '../features/meeting-history/MeetingHistory'

export default function DashboardPage() {
  const { session, profile, little } = useAuth()
  const [logs, setLogs]           = useState([])
  const [loadingLogs, setLoading] = useState(true)

  const fetchLogs = useCallback(async () => {
    if (!session) return
    setLoading(true)
    const { data } = await supabase
      .from('meeting_logs').select('*, littles(full_name)')
      .eq('big_id', session.user.id).order('date', { ascending: false })
    setLogs(data ?? [])
    setLoading(false)
  }, [session])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const now = new Date()
  const totalMeetings = logs.length
  const thisMonth = logs.filter(l => {
    const d = new Date(l.date + 'T00:00:00')
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
  const totalHours = (logs.reduce((s, l) => s + Math.min(l.duration_minutes, 180), 0) / 60)
    .toFixed(1).replace(/\.0$/, '')

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="bg-gradient-to-r from-bbbs-blue to-bbbs-blue-mid px-6 sm:px-8 py-7 text-white">
        <p className="text-sm text-white/70">Welcome back,</p>
        <h1 className="text-2xl font-extrabold mt-0.5">{profile?.full_name ?? '…'}</h1>
        {little && (
          <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 rounded-full px-4 py-1.5 text-sm mt-3">
            <span className="w-2 h-2 bg-bbbs-orange rounded-full flex-shrink-0" />
            Matched with <strong className="ml-0.5">{little.full_name}</strong>
          </div>
        )}
        <div className="flex gap-3 mt-4 flex-wrap">
          {[{ n: totalMeetings, l: 'Total Meetings' }, { n: thisMonth, l: 'This Month' }, { n: `${totalHours}h`, l: 'Total Hours' }].map(s => (
            <div key={s.l} className="bg-white/15 border border-white/20 rounded-lg px-4 py-2 text-center min-w-[80px]">
              <div className="text-xl font-extrabold">{s.n}</div>
              <div className="text-xs text-white/70 mt-0.5">{s.l}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-7 space-y-6">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-800 mb-5 pb-3 border-b-2 border-bbbs-blue-light flex items-center gap-2">
            <span className="w-2 h-2 bg-bbbs-orange rounded-full flex-shrink-0" />Log a New Meeting
          </h2>
          <LogForm onSuccess={fetchLogs} />
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-800 mb-5 pb-3 border-b-2 border-bbbs-blue-light flex items-center gap-2">
            <span className="w-2 h-2 bg-bbbs-orange rounded-full flex-shrink-0" />Meeting History
          </h2>
          {loadingLogs
            ? <div className="text-center py-8 text-gray-400 text-sm">Loading…</div>
            : <MeetingHistory logs={logs} />}
        </div>
      </div>
    </div>
  )
}
