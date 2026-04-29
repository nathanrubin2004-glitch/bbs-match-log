import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Navbar from '../components/Navbar'

const TYPE_COLORS = {
  'In-Person': 'bg-bbbs-blue-light text-bbbs-blue',
  'Outing / Activity': 'bg-bbbs-orange-light text-bbbs-orange',
  'Virtual': 'bg-bbbs-blue-light text-bbbs-blue',
  'School Visit': 'bg-green-100 text-green-800',
  'Community Event': 'bg-purple-100 text-purple-800',
}

function fmt(m) {
  if (m === 181) return '180+ min'
  const h = Math.floor(m / 60), r = m % 60
  if (!h) return `${r} min`
  if (!r) return `${h}h`
  return `${h}h ${r}m`
}

function fmtDate(s) {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function initials(n = '') {
  return n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

function totalTime(logs) {
  const mins = logs.reduce((acc, l) => acc + (l.duration_minutes === 181 ? 180 : l.duration_minutes), 0)
  const h = Math.floor(mins / 60), m = mins % 60
  if (!mins) return '0m'
  if (!h) return `${m}m`
  if (!m) return `${h}h`
  return `${h}h ${m}m`
}

export default function ContactPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [contact, setContact] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)

      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, university, organization')
        .eq('id', id)
        .eq('role', 'big')
        .maybeSingle()

      if (profile) {
        const [{ data: little }, { data: logData }] = await Promise.all([
          supabase.from('littles').select('id, full_name').eq('assigned_big_id', id).maybeSingle(),
          supabase.from('meeting_logs').select('*, littles(full_name)').eq('big_id', id).order('date', { ascending: false }),
        ])
        setContact({ type: 'big', ...profile, little })
        setLogs(logData ?? [])
      } else {
        const { data: little } = await supabase
          .from('littles')
          .select('id, full_name, school, assigned_big_id, profiles!assigned_big_id(full_name)')
          .eq('id', id)
          .maybeSingle()

        if (little) {
          const { data: logData } = await supabase
            .from('meeting_logs')
            .select('*, profiles!big_id(full_name)')
            .eq('little_id', id)
            .order('date', { ascending: false })
          setContact({ type: 'little', ...little })
          setLogs(logData ?? [])
        } else {
          setError('Contact not found.')
        }
      }

      setLoading(false)
    }
    load()
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar adminBadge />
        <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">Loading…</div>
      </div>
    )
  }

  if (error || !contact) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar adminBadge />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <p className="text-gray-500 text-sm">{error ?? 'Contact not found.'}</p>
          <button onClick={() => navigate('/admin')} className="text-bbbs-blue text-sm font-semibold hover:underline">← Back to Admin</button>
        </div>
      </div>
    )
  }

  const isBig = contact.type === 'big'
  const matchName = isBig ? (contact.little?.full_name ?? null) : (contact.profiles?.full_name ?? null)
  const hasBigDetails = isBig && (contact.phone || contact.university || contact.organization)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar adminBadge />

      <div className="bg-gradient-to-r from-gray-900 to-bbbs-blue px-6 sm:px-8 py-6 text-white">
        <button onClick={() => navigate('/admin')}
          className="text-xs text-white/60 hover:text-white font-semibold mb-5 flex items-center gap-1 transition-colors">
          ← Back to Admin
        </button>
        <div className="flex items-center gap-5">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-black flex-shrink-0 ${isBig ? 'bg-white/20' : 'bg-bbbs-orange'}`}>
            {initials(contact.full_name)}
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-extrabold">{contact.full_name}</h1>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${isBig ? 'border-white/30 text-white bg-white/10' : 'bg-bbbs-orange border-bbbs-orange text-white'}`}>
                {isBig ? 'Big' : 'Little'}
              </span>
            </div>
            {isBig && <p className="text-white/70 text-sm">{contact.email}</p>}
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-7 space-y-5">

        <div className={`grid gap-4 ${isBig ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
          <div className="bg-white rounded-xl shadow-sm px-5 py-4">
            <div className="text-2xl font-black text-gray-800">{logs.length}</div>
            <div className="text-xs text-gray-500 mt-0.5">Total Meetings</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm px-5 py-4">
            <div className="text-2xl font-black text-gray-800">{totalTime(logs)}</div>
            <div className="text-xs text-gray-500 mt-0.5">Total Time</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm px-5 py-4">
            <div className={`text-sm font-bold leading-tight ${matchName ? 'text-gray-800' : 'text-gray-400'}`}>
              {matchName ?? (isBig ? 'No Little assigned' : 'No Big assigned')}
            </div>
            <div className="text-xs text-gray-500 mt-0.5">{isBig ? 'Assigned Little' : 'Assigned Big'}</div>
          </div>
          {!isBig && (
            <div className="bg-white rounded-xl shadow-sm px-5 py-4">
              <div className={`text-sm font-bold leading-tight ${contact.school ? 'text-gray-800' : 'text-gray-400'}`}>
                {contact.school ?? 'Not recorded'}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">School</div>
            </div>
          )}
        </div>

        {hasBigDetails && (
          <div className="bg-white rounded-xl shadow-sm px-6 py-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Contact Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {contact.phone && (
                <div>
                  <div className="text-xs text-gray-500">Phone</div>
                  <div className="text-sm font-semibold text-gray-800 mt-0.5">{contact.phone}</div>
                </div>
              )}
              {contact.university && (
                <div>
                  <div className="text-xs text-gray-500">University</div>
                  <div className="text-sm font-semibold text-gray-800 mt-0.5">{contact.university}</div>
                </div>
              )}
              {contact.organization && (
                <div>
                  <div className="text-xs text-gray-500">Organization</div>
                  <div className="text-sm font-semibold text-gray-800 mt-0.5">{contact.organization}</div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-base font-bold text-gray-800">Meeting History</h2>
            <span className="bg-gray-100 text-gray-600 text-xs rounded-full px-3 py-1">{logs.length} logs</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {['Date', isBig ? 'Little' : 'Big', 'Duration', 'Type', 'Notes'].map(h => (
                    <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-5 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-gray-100 last:border-0 hover:bg-bbbs-blue-light/40 transition-colors">
                    <td className="px-5 py-3 text-sm text-gray-600 whitespace-nowrap">{fmtDate(log.date)}</td>
                    <td className="px-5 py-3 text-sm font-semibold">
                      {isBig ? (log.littles?.full_name ?? '—') : (log.profiles?.full_name ?? '—')}
                    </td>
                    <td className="px-5 py-3 text-sm whitespace-nowrap">{fmt(log.duration_minutes)}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[log.meeting_type] ?? 'bg-gray-100 text-gray-600'}`}>
                        {log.meeting_type}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-500 max-w-[220px]">
                      <span className="block truncate">{log.notes ? (log.notes.length > 60 ? log.notes.slice(0, 60) + '…' : log.notes) : '—'}</span>
                    </td>
                  </tr>
                ))}
                {!logs.length && (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-gray-400 text-sm">No meeting logs yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
