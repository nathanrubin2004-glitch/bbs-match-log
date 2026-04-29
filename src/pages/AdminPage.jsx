import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import Navbar from '../components/Navbar'
import AdminFilters from '../features/admin/AdminFilters'
import AdminTable from '../features/admin/AdminTable'
import { exportCsv } from '../features/admin/exportCsv'
import UserManagement from '../features/admin/UserManagement'

const PAGE_SIZE = 10
const EMPTY = { bigName: '', dateFrom: '', dateTo: '', meetingType: '' }

export default function AdminPage() {
  const [filters, setFilters]               = useState(EMPTY)
  const [applied, setApplied]               = useState(EMPTY)
  const [logs, setLogs]                     = useState([])
  const [totalCount, setTotalCount]         = useState(0)
  const [page, setPage]                     = useState(1)
  const [loading, setLoading]               = useState(true)
  const [showResolved, setShowResolved]     = useState(false)

  const buildQuery = useCallback((f, resolved) => {
    let q = supabase.from('meeting_logs')
      .select('*, profiles!big_id(full_name), littles(full_name)', { count: 'exact' })
      .eq('resolved', resolved)
      .order('date', { ascending: false })
    if (f.dateFrom)    q = q.gte('date', f.dateFrom)
    if (f.dateTo)      q = q.lte('date', f.dateTo)
    if (f.meetingType) q = q.eq('meeting_type', f.meetingType)
    return q
  }, [])

  const fetchLogs = useCallback(async (f, p, resolved) => {
    setLoading(true)
    let bigIds = null
    if (f.bigName) {
      const { data: ps } = await supabase.from('profiles').select('id').ilike('full_name', `%${f.bigName}%`)
      bigIds = ps?.map(r => r.id) ?? []
      if (!bigIds.length) { setLogs([]); setTotalCount(0); setLoading(false); return }
    }
    let q = buildQuery(f, resolved)
    if (bigIds) q = q.in('big_id', bigIds)
    const from = (p-1)*PAGE_SIZE
    const { data, count } = await q.range(from, from+PAGE_SIZE-1)
    setLogs(data ?? []); setTotalCount(count ?? 0); setLoading(false)
  }, [buildQuery])

  useEffect(() => { fetchLogs(applied, page, showResolved) }, [applied, page, showResolved, fetchLogs])

  async function handleResolve(id) {
    await supabase.from('meeting_logs').update({ resolved: true }).eq('id', id)
    fetchLogs(applied, page, showResolved)
  }

  async function handleExport() {
    let bigIds = null
    if (applied.bigName) {
      const { data: ps } = await supabase.from('profiles').select('id').ilike('full_name', `%${applied.bigName}%`)
      bigIds = ps?.map(r => r.id) ?? []
    }
    let q = buildQuery(applied, showResolved)
    if (bigIds) q = q.in('big_id', bigIds)
    const { data } = await q
    exportCsv(data ?? [])
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar adminBadge />
      <div className="bg-gradient-to-r from-gray-900 to-bbbs-blue px-6 sm:px-8 py-6 text-white flex justify-between items-center">
        <div>
          <p className="text-xs uppercase tracking-widest text-bbbs-orange font-bold mb-1.5">Admin Dashboard</p>
          <h1 className="text-xl font-extrabold">All Match Meeting Logs</h1>
          <p className="text-sm text-white/60 mt-1">Browse and filter logs across all active Bigs</p>
        </div>
        <div className="bg-bbbs-orange rounded-xl px-5 py-3 text-center flex-shrink-0 ml-4">
          <div className="text-3xl font-black leading-none">{totalCount}</div>
          <div className="text-xs text-white/80 mt-1">Total Logs</div>
        </div>
      </div>
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-7 space-y-5">
        <AdminFilters filters={filters} onChange={setFilters}
          onApply={() => { setApplied(filters); setPage(1) }}
          onClear={() => { setFilters(EMPTY); setApplied(EMPTY); setPage(1) }} />
        <AdminTable logs={logs} loading={loading} totalCount={totalCount}
          page={page} pageSize={PAGE_SIZE} onPageChange={setPage} onExport={handleExport}
          onResolve={handleResolve} showResolved={showResolved}
          onToggleResolved={() => { setShowResolved(v => !v); setPage(1) }} />
        <div className="border-t border-gray-200 pt-7">
          <UserManagement />
        </div>
      </div>
    </div>
  )
}
