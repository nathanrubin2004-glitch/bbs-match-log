import { useAuth } from '../contexts/AuthContext'

export default function Navbar({ adminBadge = false }) {
  const { profile, signOut } = useAuth()
  return (
    <nav className="bg-bbbs-blue h-16 flex items-center justify-between px-6 shadow-md flex-shrink-0">
      <div className="flex items-center gap-3">
        <img src="/bbbs-logo.png" alt="BBBS Logo"
          className="h-12 bg-white rounded-md px-2 py-1 object-contain" />
        <span className="text-white font-bold text-sm hidden sm:block">Match Log Portal</span>
      </div>
      <div className="flex items-center gap-3">
        {adminBadge && (
          <span className="bg-bbbs-orange text-white text-xs font-bold px-2.5 py-1 rounded-full tracking-wide">
            ADMIN
          </span>
        )}
        {profile && (
          <span className="text-white/80 text-sm hidden sm:block">{profile.full_name}</span>
        )}
        <button onClick={signOut}
          className="bg-white/15 hover:bg-white/25 text-white border border-white/30 rounded-md px-4 py-1.5 text-sm transition-colors">
          Sign Out
        </button>
      </div>
    </nav>
  )
}
