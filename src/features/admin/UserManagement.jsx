// src/features/admin/UserManagement.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

function ConfirmDialog({ name, loading, error, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={() => { if (!loading) onCancel() }}
    >
      <div
        className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-base font-bold text-gray-800 mb-2">Confirm Delete</h3>
        <p className="text-sm text-gray-600 mb-1">
          Are you sure you want to delete <span className="font-semibold">{name}</span>? This cannot be undone.
        </p>
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
        <div className="flex gap-3 justify-end mt-5">
          <button onClick={onCancel} disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors">
            {loading ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

function CreateBigForm({ onCreated }) {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone: '', university: '', organization: '' })
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    const { error } = await supabase.functions.invoke('create-big', {
      body: { full_name: form.full_name, email: form.email, password: form.password },
    })
    if (error) {
      let message = error.message
      try {
        const body = await error.context?.json()
        if (body?.error) message = body.error
      } catch {}
      setStatus({ type: 'error', message })
      setLoading(false)
      return
    }
    // Update newly created profile with extra fields
    const { data: newProfile } = await supabase.from('profiles').select('id').eq('email', form.email).maybeSingle()
    if (newProfile) {
      await supabase.from('profiles').update({
        phone: form.phone || null,
        university: form.university || null,
        organization: form.organization || null,
      }).eq('id', newProfile.id)
    }
    setStatus({ type: 'success', message: 'Big created successfully.' })
    setForm({ full_name: '', email: '', password: '', phone: '', university: '', organization: '' })
    setLoading(false)
    onCreated()
  }

  const inp = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name <span className="text-bbbs-orange">*</span></label>
          <input type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Email <span className="text-bbbs-orange">*</span></label>
          <input type="email" required value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Password <span className="text-bbbs-orange">*</span></label>
          <input type="password" required minLength={8} value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Phone <span className="text-bbbs-orange">*</span></label>
          <input type="tel" required value={form.phone} placeholder="e.g. (555) 123-4567"
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">University <span className="text-gray-400">(optional)</span></label>
          <input type="text" value={form.university} placeholder="e.g. Northeastern University"
            onChange={e => setForm(f => ({ ...f, university: e.target.value }))} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Organization <span className="text-gray-400">(optional)</span></label>
          <input type="text" value={form.organization} placeholder="e.g. BBBS Staff"
            onChange={e => setForm(f => ({ ...f, organization: e.target.value }))} className={inp} />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={loading}
          className="bg-bbbs-blue text-white font-semibold px-5 py-2 rounded-lg text-sm hover:bg-bbbs-blue/90 disabled:opacity-50 transition-colors">
          {loading ? 'Creating…' : 'Create Big'}
        </button>
        {status && (
          <p className={`text-sm font-medium ${status.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
            {status.message}
          </p>
        )}
      </div>
    </form>
  )
}

function CreateLittleForm({ bigs, onCreated }) {
  const [form, setForm] = useState({ full_name: '', assigned_big_id: '', school: '' })
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState([])

  async function handleSchoolInput(val) {
    setForm(f => ({ ...f, school: val }))
    if (!val.trim()) { setSuggestions([]); return }
    const { data } = await supabase
      .from('littles')
      .select('school')
      .ilike('school', `%${val}%`)
      .not('school', 'is', null)
      .limit(8)
    const unique = [...new Set(data?.map(r => r.school).filter(Boolean))]
    setSuggestions(unique)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    const { error } = await supabase.from('littles').insert({
      full_name: form.full_name,
      assigned_big_id: form.assigned_big_id,
      school: form.school || null,
    })
    setLoading(false)
    if (error) {
      setStatus({ type: 'error', message: error.message })
    } else {
      setStatus({ type: 'success', message: 'Little created successfully.' })
      setForm({ full_name: '', assigned_big_id: '', school: '' })
      onCreated()
    }
  }

  const inp = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name <span className="text-bbbs-orange">*</span></label>
          <input type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Assign to Big <span className="text-bbbs-orange">*</span></label>
          <select required value={form.assigned_big_id}
            onChange={e => setForm(f => ({ ...f, assigned_big_id: e.target.value }))}
            className={`${inp} bg-white`}>
            <option value="">Select a Big…</option>
            {bigs.map(b => <option key={b.id} value={b.id}>{b.full_name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2 relative">
          <label className="block text-xs font-semibold text-gray-600 mb-1">School <span className="text-gray-400">(optional)</span></label>
          <input
            type="text"
            value={form.school}
            onChange={e => handleSchoolInput(e.target.value)}
            onBlur={() => setTimeout(() => setSuggestions([]), 150)}
            placeholder="e.g. Lincoln Elementary"
            className={inp}
          />
          {suggestions.length > 0 && (
            <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1 overflow-hidden">
              {suggestions.map(s => (
                <button
                  key={s}
                  type="button"
                  onMouseDown={() => { setForm(f => ({ ...f, school: s })); setSuggestions([]) }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-bbbs-blue-light transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={loading}
          className="bg-bbbs-orange text-white font-semibold px-5 py-2 rounded-lg text-sm hover:bg-bbbs-orange/90 disabled:opacity-50 transition-colors">
          {loading ? 'Creating…' : 'Create Little'}
        </button>
        {status && (
          <p className={`text-sm font-medium ${status.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
            {status.message}
          </p>
        )}
      </div>
    </form>
  )
}

function BigsLittlesTable({ bigs, onDeleteBig, onDeleteLittle }) {
  const navigate = useNavigate()
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {['Big Name', 'Email', 'Assigned Little', 'School', 'Actions'].map(h => (
              <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-5 py-3">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bigs.map(b => (
            <tr key={b.id} className="border-b border-gray-100 last:border-0 hover:bg-bbbs-blue-light/40 transition-colors">
              <td className="px-5 py-3">
                <button onClick={() => navigate('/admin/contact/' + b.id)}
                  className="text-sm font-semibold text-bbbs-blue hover:underline">
                  {b.full_name}
                </button>
              </td>
              <td className="px-5 py-3 text-sm text-gray-600">{b.email}</td>
              <td className="px-5 py-3 text-sm">
                {b.littles?.[0]?.full_name ? (
                  <div className="flex items-center gap-2">
                    <button onClick={() => navigate('/admin/contact/' + b.littles[0].little_id)}
                      className="text-bbbs-blue hover:underline font-medium">
                      {b.littles[0].full_name}
                    </button>
                    <button onClick={() => onDeleteLittle(b.littles[0].little_id, b.littles[0].full_name)}
                      className="text-xs text-red-500 hover:text-red-700 font-semibold px-2 py-0.5 rounded border border-red-200 hover:border-red-400 transition-colors">
                      Delete
                    </button>
                  </div>
                ) : (
                  <span className="text-gray-400">No Little assigned</span>
                )}
              </td>
              <td className="px-5 py-3 text-sm text-gray-600">
                {b.littles?.[0]?.school ?? <span className="text-gray-400">—</span>}
              </td>
              <td className="px-5 py-3">
                <button onClick={() => onDeleteBig(b.id, b.full_name)}
                  className="text-xs text-red-500 hover:text-red-700 font-semibold px-3 py-1 rounded border border-red-200 hover:border-red-400 transition-colors">
                  Delete Big
                </button>
              </td>
            </tr>
          ))}
          {!bigs.length && (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-gray-400 text-sm">No Bigs found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default function UserManagement() {
  const [bigs, setBigs] = useState([])
  const [bigsLoading, setBigsLoading] = useState(true)
  const [bigsError, setBigsError] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [schoolFilter, setSchoolFilter] = useState('')

  const fetchBigs = useCallback(async () => {
    setBigsLoading(true)
    setBigsError(null)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, littles(little_id:id, full_name, school)')
        .eq('role', 'big')
        .order('full_name')
      if (error) setBigsError(error.message)
      setBigs(data ?? [])
    } finally {
      setBigsLoading(false)
    }
  }, [])

  useEffect(() => { fetchBigs() }, [fetchBigs])

  function openDeleteBig(id, name) { setDeleteError(null); setConfirmDialog({ type: 'big', id, name }) }
  function openDeleteLittle(id, name) { setDeleteError(null); setConfirmDialog({ type: 'little', id, name }) }

  async function handleConfirmDelete() {
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      if (confirmDialog.type === 'big') {
        const { error } = await supabase.functions.invoke('delete-big', { body: { userId: confirmDialog.id } })
        if (error) {
          let message = error.message
          try { const body = await error.context?.json(); if (body?.error) message = body.error } catch {}
          setDeleteError(message)
          return
        }
      } else {
        const { error } = await supabase.from('littles').delete().eq('id', confirmDialog.id)
        if (error) { setDeleteError(error.message); return }
      }
      setConfirmDialog(null)
      fetchBigs()
    } finally {
      setDeleteLoading(false)
    }
  }

  const filteredBigs = schoolFilter.trim()
    ? bigs.filter(b => b.littles?.[0]?.school?.toLowerCase().includes(schoolFilter.toLowerCase()))
    : bigs
  const matchCount = schoolFilter.trim() ? filteredBigs.length : null

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-extrabold text-gray-800">User Management</h2>

      {confirmDialog && (
        <ConfirmDialog
          name={confirmDialog.name}
          loading={deleteLoading}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={() => { if (!deleteLoading) setConfirmDialog(null) }}
        />
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-base font-bold text-gray-800">Create a Big</h3>
          <p className="text-xs text-gray-500 mt-0.5">Creates a new volunteer account with role = big</p>
        </div>
        <div className="px-6 py-5">
          <CreateBigForm onCreated={fetchBigs} />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-base font-bold text-gray-800">Create a Little</h3>
          <p className="text-xs text-gray-500 mt-0.5">Adds a child and assigns them to an existing Big</p>
        </div>
        <div className="px-6 py-5">
          <CreateLittleForm bigs={bigs} onCreated={fetchBigs} />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex flex-wrap items-center gap-4">
          <h3 className="text-base font-bold text-gray-800 flex-shrink-0">Bigs & Their Littles</h3>
          <div className="flex items-center gap-3 flex-1">
            <div className="relative max-w-xs w-full">
              <input
                type="text"
                value={schoolFilter}
                onChange={e => setSchoolFilter(e.target.value)}
                placeholder="Filter by school…"
                className="w-full border border-gray-200 rounded-lg px-3 py-1.5 pr-7 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
              />
              {schoolFilter && (
                <button onClick={() => setSchoolFilter('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none">
                  ×
                </button>
              )}
            </div>
            {matchCount !== null && (
              <span className="text-xs text-gray-500 whitespace-nowrap">
                <span className="font-bold text-gray-700">{matchCount}</span> Little{matchCount !== 1 ? 's' : ''} at this school
              </span>
            )}
          </div>
        </div>
        {bigsError && <p className="px-6 py-3 text-sm text-red-600">{bigsError}</p>}
        {bigsLoading
          ? <div className="text-center py-10 text-gray-400 text-sm">Loading…</div>
          : <BigsLittlesTable bigs={filteredBigs} onDeleteBig={openDeleteBig} onDeleteLittle={openDeleteLittle} />
        }
      </div>
    </div>
  )
}
