import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function LoginPage() {
  const [tab, setTab]           = useState('signin')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const navigate = useNavigate()

  function switchTab(next) { setTab(next); setError('') }

  async function handleSignIn(e) {
    e.preventDefault(); setError(''); setLoading(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
    navigate(profile?.role === 'admin' ? '/admin' : '/dashboard')
  }

  async function handleRegister(e) {
    e.preventDefault(); setError(''); setLoading(true)
    const { error } = await supabase.auth.signUp({
      email, password, options: { data: { full_name: fullName } },
    })
    if (error) { setError(error.message); setLoading(false); return }
    navigate('/dashboard')
  }

  const inputCls = 'w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 bg-white'

  return (
    <div className="min-h-screen bg-gradient-to-br from-bbbs-blue-light to-gray-100 flex items-center justify-center p-5">
      <div className="w-full max-w-md">
        <div className="text-center mb-7">
          <img src="/bbbs-logo.png" alt="BBBS Logo"
            className="h-14 bg-bbbs-blue rounded-xl px-4 py-2 object-contain inline-block" />
          <h1 className="text-2xl font-extrabold text-bbbs-blue mt-3">Match Log Portal</h1>
          <p className="text-gray-500 text-sm mt-1">Tracking moments that matter</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-xl">
          <div className="flex bg-gray-100 rounded-lg p-1 mb-7">
            {['signin','register'].map(t => (
              <button key={t} type="button" onClick={() => switchTab(t)}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-md transition-all ${
                  tab === t ? 'bg-white text-bbbs-blue shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {t === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">
              {error}
            </div>
          )}

          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">Email Address</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  className={inputCls} placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">Password</label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
                  className={inputCls} placeholder="••••••••" />
                <div className="flex justify-end mt-2">
                  <button type="button" className="text-bbbs-blue-mid text-sm underline">Forgot password?</button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg py-3 text-sm transition-colors disabled:opacity-60">
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Full Name <span className="text-bbbs-orange">*</span>
                </label>
                <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
                  className={inputCls} placeholder="e.g. Sarah Johnson" />
                <p className="text-xs text-gray-500 mt-1.5">Used in your dashboard greeting and visible to program staff.</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">Email Address <span className="text-bbbs-orange">*</span></label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  className={inputCls} placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">Password <span className="text-bbbs-orange">*</span></label>
                <input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)}
                  className={inputCls} placeholder="Minimum 8 characters" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg py-3 text-sm transition-colors disabled:opacity-60">
                {loading ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
        <p className="text-center mt-5 text-xs text-gray-400">Big Brothers Big Sisters · Secure Portal · © 2025</p>
      </div>
    </div>
  )
}
