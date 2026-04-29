// src/features/admin/UserManagement.jsx
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase'

function CreateBigForm({ onCreated }) {
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    const { error } = await supabase.functions.invoke('create-big', {
      body: { full_name: form.full_name, email: form.email, password: form.password },
    })
    setLoading(false)
    if (error) {
      let message = error.message
      try {
        const body = await error.context?.json()
        if (body?.error) message = body.error
      } catch {}
      setStatus({ type: 'error', message })
    } else {
      setStatus({ type: 'success', message: 'Big created successfully.' })
      setForm({ full_name: '', email: '', password: '' })
      onCreated()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="big-full-name" className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
          <input
            id="big-full-name"
            type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
        </div>
        <div>
          <label htmlFor="big-email" className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
          <input
            id="big-email"
            type="email" required value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
        </div>
        <div>
          <label htmlFor="big-password" className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
          <input
            id="big-password"
            type="password" required minLength={8} value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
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
  const [form, setForm] = useState({ full_name: '', assigned_big_id: '' })
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    const { error } = await supabase.from('littles').insert({
      full_name: form.full_name,
      assigned_big_id: form.assigned_big_id,
    })
    setLoading(false)
    if (error) {
      setStatus({ type: 'error', message: error.message })
    } else {
      setStatus({ type: 'success', message: 'Little created successfully.' })
      setForm({ full_name: '', assigned_big_id: '' })
      onCreated()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="little-full-name" className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
          <input
            id="little-full-name"
            type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
        </div>
        <div>
          <label htmlFor="little-assign-big" className="block text-xs font-semibold text-gray-600 mb-1">Assign to Big</label>
          <select id="little-assign-big" required value={form.assigned_big_id}
            onChange={e => setForm(f => ({ ...f, assigned_big_id: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue bg-white">
            <option value="">Select a Big…</option>
            {bigs.map(b => (
              <option key={b.id} value={b.id}>{b.full_name}</option>
            ))}
          </select>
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

function BigsLittlesTable({ bigs }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {['Big Name', 'Email', 'Assigned Little'].map(h => (
              <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-5 py-3">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bigs.map(b => (
            <tr key={b.id} className="border-b border-gray-100 last:border-0 hover:bg-bbbs-blue-light/40 transition-colors">
              <td className="px-5 py-3 text-sm font-semibold">{b.full_name}</td>
              <td className="px-5 py-3 text-sm text-gray-600">{b.email}</td>
              <td className="px-5 py-3 text-sm">
                {b.littles?.[0]?.full_name
                  ? b.littles[0].full_name
                  : <span className="text-gray-400">No Little assigned</span>
                }
              </td>
            </tr>
          ))}
          {!bigs.length && (
            <tr>
              <td colSpan={3} className="px-5 py-10 text-center text-gray-400 text-sm">No Bigs found.</td>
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

  const fetchBigs = useCallback(async () => {
    setBigsLoading(true)
    setBigsError(null)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, littles(full_name)')
        .eq('role', 'big')
        .order('full_name')
      if (error) setBigsError(error.message)
      setBigs(data ?? [])
    } finally {
      setBigsLoading(false)
    }
  }, [])

  useEffect(() => { fetchBigs() }, [fetchBigs])

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-extrabold text-gray-800">User Management</h2>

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
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-base font-bold text-gray-800">Bigs & Their Littles</h3>
        </div>
        {bigsError && (
          <p className="px-6 py-3 text-sm text-red-600">{bigsError}</p>
        )}
        {bigsLoading
          ? <div className="text-center py-10 text-gray-400 text-sm">Loading…</div>
          : <BigsLittlesTable bigs={bigs} />
        }
      </div>
    </div>
  )
}
