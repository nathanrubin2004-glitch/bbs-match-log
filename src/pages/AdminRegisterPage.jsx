import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const ACCESS_CODE = 'BigBrotherBigSisterBoston'

export default function AdminRegisterPage() {
  const [gateOpen, setGateOpen]   = useState(false)
  const [code, setCode]           = useState('')
  const [codeError, setCodeError] = useState('')
  const [fullName, setFullName]   = useState('')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [done, setDone]           = useState(false)
  const navigate = useNavigate()

  function handleCodeSubmit(e) {
    e.preventDefault()
    if (code === ACCESS_CODE) {
      setGateOpen(true)
      setCodeError('')
    } else {
      setCodeError('Incorrect access code.')
    }
  }

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role: 'admin' } },
    })
    setLoading(false)
    if (signUpError) { setError(signUpError.message); return }
    if (data.session) {
      navigate('/admin')
    } else {
      setDone(true)
    }
  }

  const inputCls = 'w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 bg-white'

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-bbbs-blue flex items-center justify-center p-5">
      <div className="w-full max-w-md">

        {!gateOpen && (
          <div className="bg-white rounded-2xl p-8 shadow-xl">
            <h2 className="text-lg font-bold text-gray-800 mb-6 text-center">Admin Access</h2>
            {codeError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">
                {codeError}
              </div>
            )}
            <form onSubmit={handleCodeSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Access Code
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  className={inputCls}
                  placeholder="Enter access code"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-bbbs-blue hover:bg-bbbs-blue-mid text-white font-semibold rounded-lg py-3 text-sm transition-colors"
              >
                Submit
              </button>
            </form>
          </div>
        )}

        {gateOpen && !done && (
          <div className="bg-white rounded-2xl p-8 shadow-xl">
            <div className="text-center mb-6">
              <span className="inline-block bg-bbbs-orange text-white text-xs font-bold px-3 py-1 rounded-full tracking-wide">
                ADMIN
              </span>
              <h2 className="text-lg font-bold text-gray-800 mt-3">Create Admin Account</h2>
            </div>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">
                {error}
              </div>
            )}
            <form onSubmit={handleRegister} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className={inputCls}
                  placeholder="e.g. Program Director"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={inputCls}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={inputCls}
                  placeholder="Minimum 8 characters"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg py-3 text-sm transition-colors disabled:opacity-60"
              >
                {loading ? 'Creating account…' : 'Create Admin Account'}
              </button>
            </form>
          </div>
        )}

        {done && (
          <div className="bg-white rounded-2xl p-8 shadow-xl text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-gray-800 mb-2">Account created</h2>
            <p className="text-sm text-gray-500">
              Check your email to confirm your address, then{' '}
              <a href="/login" className="text-bbbs-blue-mid underline">sign in</a>.
            </p>
          </div>
        )}

      </div>
    </div>
  )
}
