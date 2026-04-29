import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [little, setLittle]   = useState(null)

  async function loadUserData(userId) {
    const { data: profileData } = await supabase
      .from('profiles').select('*').eq('id', userId).single()
    setProfile(profileData)
    if (profileData) {
      const { data: littleData } = await supabase
        .from('littles').select('*').eq('assigned_big_id', userId).single()
      setLittle(littleData)
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) loadUserData(session.user.id)
      else setSession(null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) loadUserData(session.user.id)
      else { setProfile(null); setLittle(null) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function signOut() { await supabase.auth.signOut() }

  return (
    <AuthContext.Provider value={{ session, profile, little, signOut, loading: session === undefined }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }
