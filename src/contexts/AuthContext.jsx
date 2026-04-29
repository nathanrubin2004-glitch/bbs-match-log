import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession]       = useState(undefined)
  const [profile, setProfile]       = useState(null)
  const [little, setLittle]         = useState(null)
  const [dataLoading, setDataLoading] = useState(false)

  async function loadUserData(userId) {
    setDataLoading(true)
    const [profileResult, littleResult] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('littles').select('*').eq('assigned_big_id', userId).maybeSingle(),
    ])
    console.log('[AuthContext] userId:', userId)
    console.log('[AuthContext] profile result:', profileResult)
    console.log('[AuthContext] little result:', littleResult)
    setProfile(profileResult.data)
    setLittle(littleResult.data)
    setDataLoading(false)
  }

  useEffect(() => {
    // onAuthStateChange fires INITIAL_SESSION on mount — covers the initial load
    // without needing a separate getSession call (which would double-invoke loadUserData)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session ?? null)
      if (session) loadUserData(session.user.id)
      else { setProfile(null); setLittle(null); setDataLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function signOut() { await supabase.auth.signOut() }

  return (
    <AuthContext.Provider value={{ session, profile, little, signOut, dataLoading, loading: session === undefined }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
