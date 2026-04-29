# BBBS Match Log Portal — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold a complete Vite + React + Tailwind + Supabase web app with Login/Register, Big's Dashboard, and Admin View matching the approved wireframes.

**Architecture:** AuthContext holds session/profile/little state and wraps the entire app; React Router v6 with ProtectedRoute and AdminRoute guards enforces access control; all Supabase calls are made directly in components using a singleton client from `src/lib/supabase.js`.

**Tech Stack:** Vite, React 18 (JSX), Tailwind CSS v3, @supabase/supabase-js v2, React Router v6, Vitest, @testing-library/react

---

## File Map

```
BBBS/
  public/
    bbbs-logo.png               ← copy from project root
  src/
    main.jsx                    ← Vite entry, renders <App />
    App.jsx                     ← BrowserRouter + Routes
    index.css                   ← Tailwind directives
    test-setup.js               ← @testing-library/jest-dom import
    lib/
      supabase.js               ← createClient singleton
    contexts/
      AuthContext.jsx           ← session, profile, little, signOut
      AuthContext.test.jsx
    components/
      Navbar.jsx                ← logo + user + sign out
      Navbar.test.jsx
      ProtectedRoute.jsx        ← redirects unauthenticated users
      ProtectedRoute.test.jsx
      AdminRoute.jsx            ← redirects non-admins
      AdminRoute.test.jsx
    pages/
      LoginPage.jsx             ← /login — sign in + create account tabs
      LoginPage.test.jsx
      DashboardPage.jsx         ← /dashboard — hero + form + history
      DashboardPage.test.jsx
      AdminPage.jsx             ← /admin — filters + table
      AdminPage.test.jsx
    features/
      log-form/
        DurationPicker.jsx      ← chips on mobile, select on desktop
        DurationPicker.test.jsx
        MeetingTypePicker.jsx   ← icon grid on mobile, pills on desktop
        MeetingTypePicker.test.jsx
        LogForm.jsx             ← composes the two pickers + date + notes
        LogForm.test.jsx
      meeting-history/
        MeetingHistory.jsx      ← table of past logs
        MeetingHistory.test.jsx
      admin/
        AdminFilters.jsx        ← filter bar component
        AdminFilters.test.jsx
        AdminTable.jsx          ← table + pagination + export button
        AdminTable.test.jsx
        exportCsv.js            ← CSV serialization + download trigger
        exportCsv.test.js
  tailwind.config.js
  vite.config.js
  index.html
  .env                          ← VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
  .gitignore
```

---

## Supplemental SQL (run in Supabase AFTER Tab 5 SQL)

The Tab 5 SQL blocks admins from reading other users' profiles (needed for admin table joins). Run this additional policy:

```sql
-- Allows admins to read all profiles (required for admin view joins)
CREATE POLICY "profiles: admin reads all" ON profiles
  FOR SELECT USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin'
  );
```

---

## Task 1: Project Scaffold

**Files:**
- Modify: `package.json`, `vite.config.js`, `tailwind.config.js`, `index.html`, `.gitignore`
- Create: `src/index.css`, `src/test-setup.js`, `.env`

- [ ] **Step 1: Create Vite project and install deps**

```bash
cd /Users/nathanrubin/Desktop/BBBS
npm create vite@latest . -- --template react
npm install
npm install @supabase/supabase-js react-router-dom
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 2: Copy logo to public/**

```bash
cp /Users/nathanrubin/Desktop/BBBS/bbbs-logo.png /Users/nathanrubin/Desktop/BBBS/public/bbbs-logo.png
```

- [ ] **Step 3: Configure Tailwind**

Write `tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'bbbs-blue':         '#003087',
        'bbbs-blue-mid':     '#0052CC',
        'bbbs-blue-light':   '#E8F0F9',
        'bbbs-orange':       '#F37021',
        'bbbs-orange-light': '#FFF0E6',
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 4: Configure Vite with test settings**

Write `vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
    globals: true,
  },
})
```

- [ ] **Step 5: Add Tailwind directives**

Write `src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Test setup file**

Write `src/test-setup.js`:

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 7: Add test script to package.json**

In `package.json`, add inside `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 8: Update index.html title**

In `index.html`, change `<title>` to:
```html
<title>BBBS Match Log Portal</title>
```

- [ ] **Step 9: Create .env and update .gitignore**

Write `.env`:
```
VITE_SUPABASE_URL=https://placeholder.supabase.co
VITE_SUPABASE_ANON_KEY=placeholder-anon-key
```

Ensure `.gitignore` contains:
```
.env
.env.local
node_modules
dist
.superpowers/
```

- [ ] **Step 10: Commit scaffold**

```bash
git init
git add -A
git commit -m "feat: scaffold Vite + React + Tailwind + Supabase project"
```

Expected output: initial commit created.

---

## Task 2: Supabase Client + AuthContext

**Files:**
- Create: `src/lib/supabase.js`, `src/contexts/AuthContext.jsx`, `src/contexts/AuthContext.test.jsx`

- [ ] **Step 1: Write the failing test**

Write `src/contexts/AuthContext.test.jsx`:

```jsx
import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signOut: vi.fn().mockResolvedValue({}),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null }),
    })),
  },
}))

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>

describe('AuthContext', () => {
  it('starts with loading=true', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.loading).toBe(true)
  })

  it('sets loading=false and session=null after no session', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.session).toBe(null)
  })

  it('exposes signOut function', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(typeof result.current.signOut).toBe('function')
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test
```

Expected: FAIL — `AuthContext` module not found.

- [ ] **Step 3: Create Supabase client**

Write `src/lib/supabase.js`:

```js
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
```

- [ ] **Step 4: Create AuthContext**

Write `src/contexts/AuthContext.jsx`:

```jsx
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(null)
  const [little, setLittle]   = useState(null)

  async function loadUserData(userId) {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(profileData)

    if (profileData) {
      const { data: littleData } = await supabase
        .from('littles')
        .select('*')
        .eq('assigned_big_id', userId)
        .single()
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
      if (session) {
        loadUserData(session.user.id)
      } else {
        setProfile(null)
        setLittle(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ session, profile, little, signOut, loading: session === undefined }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test
```

Expected: 3 passing tests in AuthContext.test.jsx.

- [ ] **Step 6: Commit**

```bash
git add src/lib/supabase.js src/contexts/AuthContext.jsx src/contexts/AuthContext.test.jsx
git commit -m "feat: add Supabase client and AuthContext"
```

---

## Task 3: App Router + Route Guards

**Files:**
- Create: `src/main.jsx`, `src/App.jsx`, `src/components/ProtectedRoute.jsx`, `src/components/ProtectedRoute.test.jsx`, `src/components/AdminRoute.jsx`, `src/components/AdminRoute.test.jsx`

- [ ] **Step 1: Write failing tests**

Write `src/components/ProtectedRoute.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import ProtectedRoute from './ProtectedRoute'

const mockUseAuth = vi.fn()
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => mockUseAuth() }))

describe('ProtectedRoute', () => {
  it('renders nothing while loading', () => {
    mockUseAuth.mockReturnValue({ session: undefined, loading: true })
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><div>Protected</div></ProtectedRoute>} />
          <Route path="/login" element={<div>Login</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(container.textContent).toBe('')
  })

  it('redirects to /login when not authenticated', () => {
    mockUseAuth.mockReturnValue({ session: null, loading: false })
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><div>Protected</div></ProtectedRoute>} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Login Page')).toBeInTheDocument()
  })

  it('renders children when authenticated', () => {
    mockUseAuth.mockReturnValue({ session: { user: { id: '1' } }, loading: false })
    render(
      <MemoryRouter>
        <ProtectedRoute><div>Protected Content</div></ProtectedRoute>
      </MemoryRouter>
    )
    expect(screen.getByText('Protected Content')).toBeInTheDocument()
  })
})
```

Write `src/components/AdminRoute.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import AdminRoute from './AdminRoute'

const mockUseAuth = vi.fn()
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => mockUseAuth() }))

describe('AdminRoute', () => {
  it('redirects to /dashboard when role is big', () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: '1' } },
      profile: { role: 'big' },
      loading: false,
    })
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<AdminRoute><div>Admin</div></AdminRoute>} />
          <Route path="/dashboard" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('renders children when role is admin', () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: '1' } },
      profile: { role: 'admin' },
      loading: false,
    })
    render(
      <MemoryRouter>
        <AdminRoute><div>Admin Content</div></AdminRoute>
      </MemoryRouter>
    )
    expect(screen.getByText('Admin Content')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: FAIL — ProtectedRoute and AdminRoute not found.

- [ ] **Step 3: Create ProtectedRoute and AdminRoute**

Write `src/components/ProtectedRoute.jsx`:

```jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth()
  if (loading) return null
  if (!session) return <Navigate to="/login" replace />
  return children
}
```

Write `src/components/AdminRoute.jsx`:

```jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function AdminRoute({ children }) {
  const { session, profile, loading } = useAuth()
  if (loading) return null
  if (!session) return <Navigate to="/login" replace />
  if (profile && profile.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}
```

- [ ] **Step 4: Create App.jsx with stub page components**

Write `src/App.jsx`:

```jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import AdminPage from './pages/AdminPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={
            <ProtectedRoute><DashboardPage /></ProtectedRoute>
          } />
          <Route path="/admin" element={
            <AdminRoute><AdminPage /></AdminRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

Write `src/main.jsx`:

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

Create stub pages so the app compiles. Write `src/pages/LoginPage.jsx`:
```jsx
export default function LoginPage() { return <div>Login</div> }
```

Write `src/pages/DashboardPage.jsx`:
```jsx
export default function DashboardPage() { return <div>Dashboard</div> }
```

Write `src/pages/AdminPage.jsx`:
```jsx
export default function AdminPage() { return <div>Admin</div> }
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test
```

Expected: all route guard tests passing.

- [ ] **Step 6: Commit**

```bash
git add src/
git commit -m "feat: add App router, ProtectedRoute, and AdminRoute"
```

---

## Task 4: Navbar

**Files:**
- Create: `src/components/Navbar.jsx`, `src/components/Navbar.test.jsx`

- [ ] **Step 1: Write failing test**

Write `src/components/Navbar.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import Navbar from './Navbar'

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ profile: { full_name: 'Sarah Johnson' }, signOut: vi.fn() }),
}))

describe('Navbar', () => {
  it('renders the BBBS logo', () => {
    render(<MemoryRouter><Navbar /></MemoryRouter>)
    expect(screen.getByAltText('BBBS Logo')).toBeInTheDocument()
  })

  it('shows user name', () => {
    render(<MemoryRouter><Navbar /></MemoryRouter>)
    expect(screen.getByText('Sarah Johnson')).toBeInTheDocument()
  })

  it('shows ADMIN badge when adminBadge prop is true', () => {
    render(<MemoryRouter><Navbar adminBadge /></MemoryRouter>)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
  })

  it('does not show ADMIN badge by default', () => {
    render(<MemoryRouter><Navbar /></MemoryRouter>)
    expect(screen.queryByText('ADMIN')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test -- --reporter=verbose 2>&1 | grep -A5 "Navbar"
```

Expected: FAIL — Navbar not found.

- [ ] **Step 3: Implement Navbar**

Write `src/components/Navbar.jsx`:

```jsx
import { useAuth } from '../contexts/AuthContext'

export default function Navbar({ adminBadge = false }) {
  const { profile, signOut } = useAuth()

  return (
    <nav className="bg-bbbs-blue h-16 flex items-center justify-between px-6 shadow-md flex-shrink-0">
      <div className="flex items-center gap-3">
        <img
          src="/bbbs-logo.png"
          alt="BBBS Logo"
          className="h-10 bg-white rounded-md px-2 py-1 object-contain"
        />
        <span className="text-white font-bold text-sm hidden sm:block leading-tight">
          Match Log Portal
        </span>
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
        <button
          onClick={signOut}
          className="bg-white/15 hover:bg-white/25 text-white border border-white/30 rounded-md px-4 py-1.5 text-sm transition-colors"
        >
          Sign Out
        </button>
      </div>
    </nav>
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all Navbar tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/components/Navbar.jsx src/components/Navbar.test.jsx
git commit -m "feat: add Navbar component"
```

---

## Task 5: Login Page

**Files:**
- Create: `src/pages/LoginPage.jsx`, `src/pages/LoginPage.test.jsx`

- [ ] **Step 1: Write failing tests**

Write `src/pages/LoginPage.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import LoginPage from './LoginPage'

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ data: { user: { id: '1' } }, error: null }),
      signUp: vi.fn().mockResolvedValue({ data: {}, error: null }),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { role: 'big' } }),
    })),
  },
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useNavigate: () => vi.fn() }
})

describe('LoginPage', () => {
  it('renders Sign In tab by default', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.getByText('Sign In')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
  })

  it('switches to Create Account tab', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))
    expect(screen.getByPlaceholderText('e.g. Sarah Johnson')).toBeInTheDocument()
  })

  it('shows Full Name field on Create Account tab', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))
    expect(screen.getByPlaceholderText('e.g. Sarah Johnson')).toBeInTheDocument()
  })

  it('renders the BBBS logo', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.getByAltText('BBBS Logo')).toBeInTheDocument()
  })

  it('shows tagline', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.getByText('Tracking moments that matter')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test
```

Expected: FAIL — LoginPage stub renders "Login", not expected elements.

- [ ] **Step 3: Implement LoginPage**

Write `src/pages/LoginPage.jsx`:

```jsx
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

  function switchTab(next) {
    setTab(next)
    setError('')
  }

  async function handleSignIn(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', data.user.id).single()
    navigate(profile?.role === 'admin' ? '/admin' : '/dashboard')
  }

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (error) { setError(error.message); setLoading(false); return }
    navigate('/dashboard')
  }

  const inputCls = 'w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 bg-white'

  return (
    <div className="min-h-screen bg-gradient-to-br from-bbbs-blue-light to-gray-100 flex items-center justify-center p-5">
      <div className="w-full max-w-md">

        {/* Logo + tagline */}
        <div className="text-center mb-7">
          <img
            src="/bbbs-logo.png"
            alt="BBBS Logo"
            className="h-14 bg-bbbs-blue rounded-xl px-4 py-2 object-contain inline-block"
          />
          <h1 className="text-2xl font-extrabold text-bbbs-blue mt-3">Match Log Portal</h1>
          <p className="text-gray-500 text-sm mt-1">Tracking moments that matter</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl p-8 shadow-xl">

          {/* Tab toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1 mb-7">
            {['signin', 'register'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => switchTab(t)}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-md transition-all ${
                  tab === t
                    ? 'bg-white text-bbbs-blue shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {t === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">
              {error}
            </div>
          )}

          {/* Sign In */}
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
                  <button type="button" className="text-bbbs-blue-mid text-sm underline">
                    Forgot password?
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg py-3 text-sm transition-colors disabled:opacity-60">
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>
          )}

          {/* Create Account */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Full Name <span className="text-bbbs-orange">*</span>
                </label>
                <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
                  className={inputCls} placeholder="e.g. Sarah Johnson" />
                <p className="text-xs text-gray-500 mt-1.5">
                  Used in your dashboard greeting and visible to program staff.
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Email Address <span className="text-bbbs-orange">*</span>
                </label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  className={inputCls} placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                  Password <span className="text-bbbs-orange">*</span>
                </label>
                <input type="password" required minLength={8} value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={inputCls} placeholder="Minimum 8 characters" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg py-3 text-sm transition-colors disabled:opacity-60">
                {loading ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          )}
        </div>

        <p className="text-center mt-5 text-xs text-gray-400">
          Big Brothers Big Sisters · Secure Portal · © 2025
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all LoginPage tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/pages/LoginPage.jsx src/pages/LoginPage.test.jsx
git commit -m "feat: implement Login/Register page"
```

---

## Task 6: DurationPicker + MeetingTypePicker

**Files:**
- Create: `src/features/log-form/DurationPicker.jsx`, `src/features/log-form/DurationPicker.test.jsx`, `src/features/log-form/MeetingTypePicker.jsx`, `src/features/log-form/MeetingTypePicker.test.jsx`

- [ ] **Step 1: Write failing tests**

Write `src/features/log-form/DurationPicker.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import DurationPicker from './DurationPicker'

describe('DurationPicker', () => {
  it('renders all duration options', () => {
    render(<DurationPicker value={null} onChange={vi.fn()} />)
    expect(screen.getAllByText(/30m|30 min/).length).toBeGreaterThan(0)
  })

  it('calls onChange with numeric value when chip clicked', () => {
    const onChange = vi.fn()
    render(<DurationPicker value={null} onChange={onChange} />)
    fireEvent.click(screen.getAllByText(/30m|30 min/)[0])
    expect(onChange).toHaveBeenCalledWith(30)
  })

  it('marks selected chip as active', () => {
    render(<DurationPicker value={60} onChange={vi.fn()} />)
    const chip = screen.getAllByText(/1h|60 min/)[0]
    expect(chip.closest('button')).toHaveClass('border-bbbs-blue')
  })
})
```

Write `src/features/log-form/MeetingTypePicker.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import MeetingTypePicker from './MeetingTypePicker'

describe('MeetingTypePicker', () => {
  it('renders all meeting types', () => {
    render(<MeetingTypePicker value="" onChange={vi.fn()} />)
    expect(screen.getAllByText(/In-Person/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Virtual/).length).toBeGreaterThan(0)
  })

  it('calls onChange when a type is selected', () => {
    const onChange = vi.fn()
    render(<MeetingTypePicker value="" onChange={onChange} />)
    fireEvent.click(screen.getAllByText(/In-Person/)[0])
    expect(onChange).toHaveBeenCalledWith('In-Person')
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: FAIL — components not found.

- [ ] **Step 3: Implement DurationPicker**

```bash
mkdir -p /Users/nathanrubin/Desktop/BBBS/src/features/log-form
```

Write `src/features/log-form/DurationPicker.jsx`:

```jsx
const DURATIONS = [
  { label: '30m',   value: 30  },
  { label: '1h',    value: 60  },
  { label: '1.5h',  value: 90  },
  { label: '2h',    value: 120 },
  { label: '2.5h',  value: 150 },
  { label: '3h+',   value: 181 },
]

const DURATION_LABELS = {
  30: '30 min', 60: '60 min', 90: '90 min',
  120: '120 min', 150: '150 min', 181: '180+ min',
}

export default function DurationPicker({ value, onChange }) {
  return (
    <>
      {/* Mobile: tap chips */}
      <div className="flex flex-wrap gap-2 sm:hidden">
        {DURATIONS.map(d => (
          <button
            key={d.value}
            type="button"
            onClick={() => onChange(d.value)}
            className={`px-4 py-3 min-h-[48px] rounded-lg border-2 text-sm font-semibold transition-all ${
              value === d.value
                ? 'bg-bbbs-blue-light border-bbbs-blue text-bbbs-blue'
                : 'bg-gray-100 border-gray-200 text-gray-600 active:bg-gray-200'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* Desktop: select dropdown */}
      <select
        value={value ?? ''}
        onChange={e => onChange(Number(e.target.value))}
        className="hidden sm:block w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 bg-white"
      >
        <option value="" disabled>Select duration</option>
        {DURATIONS.map(d => (
          <option key={d.value} value={d.value}>{DURATION_LABELS[d.value]}</option>
        ))}
      </select>
    </>
  )
}
```

- [ ] **Step 4: Implement MeetingTypePicker**

Write `src/features/log-form/MeetingTypePicker.jsx`:

```jsx
const TYPES = [
  { label: 'In-Person',         icon: '🤝', value: 'In-Person' },
  { label: 'Outing / Activity', icon: '🎡', value: 'Outing / Activity' },
  { label: 'Virtual',           icon: '💻', value: 'Virtual' },
  { label: 'School Visit',      icon: '🏫', value: 'School Visit' },
  { label: 'Community Event',   icon: '🌟', value: 'Community Event' },
]

export default function MeetingTypePicker({ value, onChange }) {
  return (
    <>
      {/* Mobile: 2-column icon grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {TYPES.map(t => (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={`flex flex-col items-center justify-center gap-1.5 min-h-[72px] rounded-xl border-2 text-sm font-semibold transition-all ${
              value === t.value
                ? 'bg-bbbs-blue border-bbbs-blue text-white'
                : 'bg-gray-100 border-gray-200 text-gray-600'
            }`}
          >
            <span className="text-2xl">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Desktop: pill selector */}
      <div className="hidden sm:flex flex-wrap gap-2">
        {TYPES.map(t => (
          <button
            key={t.value}
            type="button"
            onClick={() => onChange(t.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border-2 transition-all ${
              value === t.value
                ? 'bg-bbbs-blue border-bbbs-blue text-white font-semibold'
                : 'bg-white border-gray-200 text-gray-600 hover:border-bbbs-blue-mid hover:text-bbbs-blue-mid'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </>
  )
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npm test
```

Expected: all DurationPicker and MeetingTypePicker tests passing.

- [ ] **Step 6: Commit**

```bash
git add src/features/
git commit -m "feat: add DurationPicker and MeetingTypePicker components"
```

---

## Task 7: LogForm

**Files:**
- Create: `src/features/log-form/LogForm.jsx`, `src/features/log-form/LogForm.test.jsx`

- [ ] **Step 1: Write failing tests**

Write `src/features/log-form/LogForm.test.jsx`:

```jsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import LogForm from './LogForm'

const mockInsert = vi.fn().mockResolvedValue({ error: null })
vi.mock('../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({ insert: mockInsert })),
  },
}))

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'big-1' } },
    little:  { id: 'little-1', full_name: 'Marcus T.' },
  }),
}))

describe('LogForm', () => {
  it('renders date, notes, and submit button', () => {
    render(<LogForm />)
    expect(screen.getByLabelText(/Date of Meeting/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/What did you do/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Save Meeting Log/i })).toBeInTheDocument()
  })

  it('shows error when duration not selected and form submitted', async () => {
    render(<LogForm />)
    fireEvent.click(screen.getByRole('button', { name: /Save Meeting Log/i }))
    await waitFor(() => {
      expect(screen.getByText(/select a duration/i)).toBeInTheDocument()
    })
  })

  it('shows error when meeting type not selected', async () => {
    render(<LogForm />)
    // Select a duration chip (rendered in jsdom — no sm: breakpoint hiding)
    fireEvent.click(screen.getAllByText(/30m|30 min/)[0])
    fireEvent.click(screen.getByRole('button', { name: /Save Meeting Log/i }))
    await waitFor(() => {
      expect(screen.getByText(/select a meeting type/i)).toBeInTheDocument()
    })
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test
```

Expected: FAIL — LogForm not found.

- [ ] **Step 3: Implement LogForm**

Write `src/features/log-form/LogForm.jsx`:

```jsx
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import DurationPicker from './DurationPicker'
import MeetingTypePicker from './MeetingTypePicker'

export default function LogForm({ onSuccess }) {
  const { session, little } = useAuth()
  const [date, setDate]             = useState(new Date().toISOString().split('T')[0])
  const [duration, setDuration]     = useState(null)
  const [meetingType, setMeetingType] = useState('')
  const [notes, setNotes]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!duration)     { setError('Please select a duration.');      return }
    if (!meetingType)  { setError('Please select a meeting type.');   return }
    setError('')
    setLoading(true)

    const { error: insertError } = await supabase.from('meeting_logs').insert({
      big_id:           session.user.id,
      little_id:        little.id,
      date,
      duration_minutes: duration,
      meeting_type:     meetingType,
      notes:            notes || null,
    })

    setLoading(false)
    if (insertError) { setError(insertError.message); return }

    setDuration(null)
    setMeetingType('')
    setNotes('')
    setDate(new Date().toISOString().split('T')[0])
    onSuccess?.()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1.5">
            Date of Meeting
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-[16px] sm:text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1.5">Duration</label>
          <DurationPicker value={duration} onChange={setDuration} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-800 mb-2">Meeting Type</label>
        <MeetingTypePicker value={meetingType} onChange={setMeetingType} />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-800 mb-1.5">
          Notes{' '}
          <span className="text-gray-400 font-normal text-xs ml-1">optional</span>
        </label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={4}
          placeholder="What did you do together? Any highlights or concerns to share with your coordinator?"
          className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-[16px] sm:text-sm outline-none focus:border-bbbs-blue-mid focus:ring-2 focus:ring-blue-100 resize-y"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto bg-bbbs-orange hover:bg-orange-600 text-white font-semibold rounded-lg px-8 py-3 text-sm transition-colors disabled:opacity-60"
        >
          {loading ? 'Saving…' : 'Save Meeting Log'}
        </button>
      </div>
    </form>
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all LogForm tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/features/log-form/LogForm.jsx src/features/log-form/LogForm.test.jsx
git commit -m "feat: implement LogForm with validation"
```

---

## Task 8: MeetingHistory

**Files:**
- Create: `src/features/meeting-history/MeetingHistory.jsx`, `src/features/meeting-history/MeetingHistory.test.jsx`

- [ ] **Step 1: Write failing tests**

```bash
mkdir -p /Users/nathanrubin/Desktop/BBBS/src/features/meeting-history
```

Write `src/features/meeting-history/MeetingHistory.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import MeetingHistory from './MeetingHistory'

const SAMPLE_LOGS = [
  {
    id: '1',
    date: '2025-04-14',
    duration_minutes: 90,
    meeting_type: 'In-Person',
    notes: 'Played basketball at the rec center',
    littles: { full_name: 'Marcus T.' },
  },
  {
    id: '2',
    date: '2025-03-29',
    duration_minutes: 181,
    meeting_type: 'Outing / Activity',
    notes: null,
    littles: { full_name: 'Marcus T.' },
  },
]

describe('MeetingHistory', () => {
  it('shows empty state when no logs', () => {
    render(<MeetingHistory logs={[]} />)
    expect(screen.getByText(/No meeting logs yet/i)).toBeInTheDocument()
  })

  it('renders a row for each log', () => {
    render(<MeetingHistory logs={SAMPLE_LOGS} />)
    expect(screen.getAllByText('Marcus T.')).toHaveLength(2)
  })

  it('renders meeting type badge', () => {
    render(<MeetingHistory logs={SAMPLE_LOGS} />)
    expect(screen.getByText('In-Person')).toBeInTheDocument()
  })

  it('formats 181 minutes as 180+ min', () => {
    render(<MeetingHistory logs={SAMPLE_LOGS} />)
    expect(screen.getByText('180+ min')).toBeInTheDocument()
  })

  it('formats 90 minutes as 1h 30m', () => {
    render(<MeetingHistory logs={SAMPLE_LOGS} />)
    expect(screen.getByText('1h 30m')).toBeInTheDocument()
  })

  it('shows em-dash for null notes', () => {
    render(<MeetingHistory logs={SAMPLE_LOGS} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test
```

Expected: FAIL — MeetingHistory not found.

- [ ] **Step 3: Implement MeetingHistory**

Write `src/features/meeting-history/MeetingHistory.jsx`:

```jsx
const TYPE_COLORS = {
  'In-Person':         'bg-bbbs-blue-light text-bbbs-blue',
  'Outing / Activity': 'bg-bbbs-orange-light text-bbbs-orange',
  'Virtual':           'bg-bbbs-blue-light text-bbbs-blue',
  'School Visit':      'bg-green-100 text-green-800',
  'Community Event':   'bg-purple-100 text-purple-800',
}

function formatDuration(minutes) {
  if (minutes === 181) return '180+ min'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export default function MeetingHistory({ logs = [] }) {
  if (logs.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 text-sm">
        No meeting logs yet. Submit your first one above!
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {['Date', 'Little', 'Duration', 'Type', 'Notes'].map(h => (
              <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-3 py-2 border-b-2 border-gray-200 last:hidden md:last:table-cell">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {logs.map(log => (
            <tr key={log.id} className="hover:bg-bbbs-blue-light/50 transition-colors">
              <td className="px-3 py-3 text-sm text-gray-600 border-b border-gray-100 whitespace-nowrap">
                {formatDate(log.date)}
              </td>
              <td className="px-3 py-3 text-sm font-semibold border-b border-gray-100">
                {log.littles?.full_name ?? '—'}
              </td>
              <td className="px-3 py-3 text-sm border-b border-gray-100 whitespace-nowrap">
                {formatDuration(log.duration_minutes)}
              </td>
              <td className="px-3 py-3 border-b border-gray-100">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[log.meeting_type] ?? 'bg-gray-100 text-gray-600'}`}>
                  {log.meeting_type}
                </span>
              </td>
              <td className="px-3 py-3 text-sm text-gray-500 border-b border-gray-100 max-w-xs hidden md:table-cell">
                {log.notes
                  ? log.notes.length > 80 ? log.notes.slice(0, 80) + '…' : log.notes
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all MeetingHistory tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/features/meeting-history/
git commit -m "feat: implement MeetingHistory table"
```

---

## Task 9: Dashboard Page

**Files:**
- Create: `src/pages/DashboardPage.jsx`, `src/pages/DashboardPage.test.jsx`

- [ ] **Step 1: Write failing tests**

Write `src/pages/DashboardPage.test.jsx`:

```jsx
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import DashboardPage from './DashboardPage'

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq:     vi.fn().mockReturnThis(),
      order:  vi.fn().mockResolvedValue({ data: [] }),
    })),
  },
}))

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'big-1' } },
    profile: { full_name: 'Sarah Johnson', role: 'big' },
    little:  { id: 'little-1', full_name: 'Marcus Thompson' },
    signOut: vi.fn(),
  }),
}))

describe('DashboardPage', () => {
  it('shows welcome greeting with Big name', async () => {
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText('Sarah Johnson')).toBeInTheDocument()
    })
  })

  it("shows Little's name in hero", async () => {
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText(/Marcus Thompson/)).toBeInTheDocument()
    })
  })

  it('renders the log form', async () => {
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText('Log a New Meeting')).toBeInTheDocument()
    })
  })

  it('renders meeting history section', async () => {
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText('Meeting History')).toBeInTheDocument()
    })
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test
```

Expected: FAIL — DashboardPage stub doesn't have expected content.

- [ ] **Step 3: Implement DashboardPage**

Write `src/pages/DashboardPage.jsx`:

```jsx
import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import Navbar from '../components/Navbar'
import LogForm from '../features/log-form/LogForm'
import MeetingHistory from '../features/meeting-history/MeetingHistory'

export default function DashboardPage() {
  const { session, profile, little } = useAuth()
  const [logs, setLogs]         = useState([])
  const [loadingLogs, setLoadingLogs] = useState(true)

  const fetchLogs = useCallback(async () => {
    if (!session) return
    setLoadingLogs(true)
    const { data } = await supabase
      .from('meeting_logs')
      .select('*, littles(full_name)')
      .eq('big_id', session.user.id)
      .order('date', { ascending: false })
    setLogs(data ?? [])
    setLoadingLogs(false)
  }, [session])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const now          = new Date()
  const totalMeetings = logs.length
  const thisMonth     = logs.filter(l => {
    const d = new Date(l.date + 'T00:00:00')
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
  const totalMinutes  = logs.reduce((sum, l) => sum + Math.min(l.duration_minutes, 180), 0)
  const totalHours    = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '')

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      {/* Hero */}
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
          {[
            { n: totalMeetings, l: 'Total Meetings' },
            { n: thisMonth,     l: 'This Month' },
            { n: `${totalHours}h`, l: 'Total Hours' },
          ].map(s => (
            <div key={s.l} className="bg-white/15 border border-white/20 rounded-lg px-4 py-2 text-center min-w-[80px]">
              <div className="text-xl font-extrabold">{s.n}</div>
              <div className="text-xs text-white/70 mt-0.5">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-7 space-y-6">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-800 mb-5 pb-3 border-b-2 border-bbbs-blue-light flex items-center gap-2">
            <span className="w-2 h-2 bg-bbbs-orange rounded-full flex-shrink-0" />
            Log a New Meeting
          </h2>
          <LogForm onSuccess={fetchLogs} />
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-800 mb-5 pb-3 border-b-2 border-bbbs-blue-light flex items-center gap-2">
            <span className="w-2 h-2 bg-bbbs-orange rounded-full flex-shrink-0" />
            Meeting History
          </h2>
          {loadingLogs
            ? <div className="text-center py-8 text-gray-400 text-sm">Loading…</div>
            : <MeetingHistory logs={logs} />}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all DashboardPage tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/pages/DashboardPage.jsx src/pages/DashboardPage.test.jsx
git commit -m "feat: implement Big's Dashboard page"
```

---

## Task 10: Admin Utilities (Filters + CSV Export + Table)

**Files:**
- Create: `src/features/admin/AdminFilters.jsx`, `src/features/admin/AdminFilters.test.jsx`, `src/features/admin/exportCsv.js`, `src/features/admin/exportCsv.test.js`, `src/features/admin/AdminTable.jsx`, `src/features/admin/AdminTable.test.jsx`

- [ ] **Step 1: Write failing tests**

```bash
mkdir -p /Users/nathanrubin/Desktop/BBBS/src/features/admin
```

Write `src/features/admin/exportCsv.test.js`:

```js
import { describe, it, expect, vi } from 'vitest'
import { exportCsv } from './exportCsv'

describe('exportCsv', () => {
  it('triggers a download anchor click', () => {
    const createElementSpy = vi.spyOn(document, 'createElement')
    const mockAnchor = { href: '', download: '', click: vi.fn(), style: {} }
    createElementSpy.mockReturnValueOnce(mockAnchor)
    vi.spyOn(document.body, 'appendChild').mockImplementationOnce(() => {})
    vi.spyOn(document.body, 'removeChild').mockImplementationOnce(() => {})

    exportCsv([{ id: '1', date: '2025-04-14', duration_minutes: 90,
      meeting_type: 'In-Person', notes: 'test',
      profiles: { full_name: 'Sarah J.' },
      littles: { full_name: 'Marcus T.' } }])

    expect(mockAnchor.click).toHaveBeenCalled()
    expect(mockAnchor.download).toMatch(/\.csv$/)
    createElementSpy.mockRestore()
  })

  it('produces a CSV with correct headers', () => {
    const urls = []
    vi.stubGlobal('URL', { createObjectURL: (b) => { urls.push(b); return 'blob:x' }, revokeObjectURL: vi.fn() })
    const mockAnchor = { href: '', download: '', click: vi.fn(), style: {} }
    vi.spyOn(document, 'createElement').mockReturnValueOnce(mockAnchor)
    vi.spyOn(document.body, 'appendChild').mockImplementationOnce(() => {})
    vi.spyOn(document.body, 'removeChild').mockImplementationOnce(() => {})

    exportCsv([])

    const blob = urls[0]
    expect(blob).toBeInstanceOf(Blob)
  })
})
```

Write `src/features/admin/AdminFilters.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import AdminFilters from './AdminFilters'

const EMPTY = { bigName: '', dateFrom: '', dateTo: '', meetingType: '' }

describe('AdminFilters', () => {
  it('renders all filter inputs', () => {
    render(<AdminFilters filters={EMPTY} onChange={vi.fn()} onApply={vi.fn()} onClear={vi.fn()} />)
    expect(screen.getByPlaceholderText(/Search by name/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Apply/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Clear/i })).toBeInTheDocument()
  })

  it('calls onChange when name input changes', () => {
    const onChange = vi.fn()
    render(<AdminFilters filters={EMPTY} onChange={onChange} onApply={vi.fn()} onClear={vi.fn()} />)
    fireEvent.change(screen.getByPlaceholderText(/Search by name/i), { target: { value: 'Sarah' } })
    expect(onChange).toHaveBeenCalledWith({ ...EMPTY, bigName: 'Sarah' })
  })

  it('calls onApply when Apply Filters clicked', () => {
    const onApply = vi.fn()
    render(<AdminFilters filters={EMPTY} onChange={vi.fn()} onApply={onApply} onClear={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Apply/i }))
    expect(onApply).toHaveBeenCalled()
  })
})
```

Write `src/features/admin/AdminTable.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import AdminTable from './AdminTable'

const LOGS = [
  { id: '1', date: '2025-04-28', duration_minutes: 90, meeting_type: 'In-Person',
    notes: 'Test note', profiles: { full_name: 'Sarah Johnson' }, littles: { full_name: 'Marcus T.' } },
  { id: '2', date: '2025-04-27', duration_minutes: 120, meeting_type: 'Virtual',
    notes: null, profiles: { full_name: 'David Kim' }, littles: { full_name: 'Jaylen M.' } },
]

describe('AdminTable', () => {
  it('renders log rows', () => {
    render(<AdminTable logs={LOGS} loading={false} totalCount={2}
      page={1} pageSize={10} onPageChange={vi.fn()} onExport={vi.fn()} />)
    expect(screen.getByText('Sarah Johnson')).toBeInTheDocument()
    expect(screen.getByText('David Kim')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    render(<AdminTable logs={[]} loading={true} totalCount={0}
      page={1} pageSize={10} onPageChange={vi.fn()} onExport={vi.fn()} />)
    expect(screen.getByText(/Loading/i)).toBeInTheDocument()
  })

  it('calls onExport when export button clicked', () => {
    const onExport = vi.fn()
    render(<AdminTable logs={LOGS} loading={false} totalCount={2}
      page={1} pageSize={10} onPageChange={vi.fn()} onExport={onExport} />)
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }))
    expect(onExport).toHaveBeenCalled()
  })

  it('shows correct pagination info', () => {
    render(<AdminTable logs={LOGS} loading={false} totalCount={47}
      page={1} pageSize={10} onPageChange={vi.fn()} onExport={vi.fn()} />)
    expect(screen.getByText(/1–10 of 47/i)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: FAIL — all admin components not found.

- [ ] **Step 3: Implement exportCsv**

Write `src/features/admin/exportCsv.js`:

```js
const HEADERS = ['Big Name', 'Little Name', 'Date', 'Duration (min)', 'Meeting Type', 'Notes']

function formatDuration(minutes) {
  if (minutes === 181) return '180+'
  return String(minutes)
}

function escapeCsv(val) {
  if (val == null) return ''
  const s = String(val)
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s
}

export function exportCsv(logs) {
  const rows = [
    HEADERS.join(','),
    ...logs.map(l => [
      escapeCsv(l.profiles?.full_name),
      escapeCsv(l.littles?.full_name),
      escapeCsv(l.date),
      escapeCsv(formatDuration(l.duration_minutes)),
      escapeCsv(l.meeting_type),
      escapeCsv(l.notes),
    ].join(',')),
  ]

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `bbbs-logs-${new Date().toISOString().slice(0, 10)}.csv`
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
```

- [ ] **Step 4: Implement AdminFilters**

Write `src/features/admin/AdminFilters.jsx`:

```jsx
const MEETING_TYPES = [
  'In-Person', 'Outing / Activity', 'Virtual', 'School Visit', 'Community Event',
]

export default function AdminFilters({ filters, onChange, onApply, onClear }) {
  const inputCls = 'w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-gray-50 outline-none focus:border-bbbs-blue-mid focus:bg-white'

  return (
    <div className="bg-white rounded-xl p-5 shadow-sm">
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
            Big's Name
          </label>
          <input
            type="text"
            value={filters.bigName}
            onChange={e => onChange({ ...filters, bigName: e.target.value })}
            placeholder="Search by name…"
            className={inputCls}
          />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
            Date From
          </label>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={e => onChange({ ...filters, dateFrom: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
            Date To
          </label>
          <input
            type="date"
            value={filters.dateTo}
            onChange={e => onChange({ ...filters, dateTo: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs font-bold uppercase tracking-wide text-gray-500 mb-1.5">
            Meeting Type
          </label>
          <select
            value={filters.meetingType}
            onChange={e => onChange({ ...filters, meetingType: e.target.value })}
            className={inputCls}
          >
            <option value="">All Types</option>
            {MEETING_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button
          onClick={onApply}
          className="bg-bbbs-blue hover:bg-bbbs-blue-mid text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap"
        >
          Apply Filters
        </button>
        <button
          onClick={onClear}
          className="border border-gray-200 text-gray-600 hover:border-gray-400 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap"
        >
          Clear
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Implement AdminTable**

Write `src/features/admin/AdminTable.jsx`:

```jsx
const TYPE_COLORS = {
  'In-Person':         'bg-bbbs-blue-light text-bbbs-blue',
  'Outing / Activity': 'bg-bbbs-orange-light text-bbbs-orange',
  'Virtual':           'bg-bbbs-blue-light text-bbbs-blue',
  'School Visit':      'bg-green-100 text-green-800',
  'Community Event':   'bg-purple-100 text-purple-800',
}

const AVATAR_COLORS = [
  'bg-bbbs-blue', 'bg-cyan-600', 'bg-violet-600', 'bg-emerald-600', 'bg-bbbs-orange',
]

function initials(name = '') {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

function formatDuration(minutes) {
  if (minutes === 181) return '180+ min'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export default function AdminTable({ logs, loading, totalCount, page, pageSize, onPageChange, onExport }) {
  const totalPages = Math.ceil(totalCount / pageSize)
  const startRow   = (page - 1) * pageSize + 1
  const endRow     = Math.min(page * pageSize, totalCount)

  const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1)

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h2 className="text-base font-bold text-gray-800">Meeting Logs</h2>
        <div className="flex items-center gap-3">
          <span className="bg-gray-100 text-gray-600 text-xs rounded-full px-3 py-1">
            {totalCount} entries
          </span>
          <button
            onClick={onExport}
            className="border border-gray-200 hover:border-bbbs-blue text-gray-600 hover:text-bbbs-blue font-semibold px-4 py-1.5 rounded-lg text-sm transition-colors flex items-center gap-1.5"
          >
            ↓ Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">Loading…</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {['Big (Volunteer)', 'Little', 'Date ↓', 'Duration', 'Type', 'Notes'].map(h => (
                  <th key={h} className="text-left text-xs font-bold uppercase tracking-wider text-gray-500 px-5 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log, i) => (
                <tr key={log.id} className="hover:bg-bbbs-blue-light/40 transition-colors border-b border-gray-100 last:border-0">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                        {initials(log.profiles?.full_name)}
                      </div>
                      <span className="text-sm font-semibold">{log.profiles?.full_name ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm font-semibold">{log.littles?.full_name ?? '—'}</td>
                  <td className="px-5 py-3 text-sm text-gray-600 whitespace-nowrap">{formatDate(log.date)}</td>
                  <td className="px-5 py-3 text-sm whitespace-nowrap">{formatDuration(log.duration_minutes)}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[log.meeting_type] ?? 'bg-gray-100 text-gray-600'}`}>
                      {log.meeting_type}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500 max-w-[220px]">
                    <span className="block truncate">
                      {log.notes ? (log.notes.length > 60 ? log.notes.slice(0, 60) + '…' : log.notes) : '—'}
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-400 text-sm">
                    No logs match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-200 bg-gray-50">
          <span className="text-xs text-gray-500">
            Showing {startRow}–{endRow} of {totalCount} entries
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 bg-white text-sm text-gray-600 disabled:opacity-40 hover:border-bbbs-blue hover:text-bbbs-blue transition-colors"
            >
              ‹
            </button>
            {pageNumbers.map(n => (
              <button
                key={n}
                onClick={() => onPageChange(n)}
                className={`w-8 h-8 flex items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                  page === n
                    ? 'bg-bbbs-blue border-bbbs-blue text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-bbbs-blue hover:text-bbbs-blue'
                }`}
              >
                {n}
              </button>
            ))}
            {totalPages > 5 && <span className="w-8 h-8 flex items-center justify-center text-sm text-gray-400">…</span>}
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages}
              className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 bg-white text-sm text-gray-600 disabled:opacity-40 hover:border-bbbs-blue hover:text-bbbs-blue transition-colors"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 6: Run tests — expect PASS**

```bash
npm test
```

Expected: all admin utility tests passing.

- [ ] **Step 7: Commit**

```bash
git add src/features/admin/
git commit -m "feat: add AdminFilters, AdminTable, and exportCsv"
```

---

## Task 11: Admin Page

**Files:**
- Create: `src/pages/AdminPage.jsx`, `src/pages/AdminPage.test.jsx`

- [ ] **Step 1: Write failing tests**

Write `src/pages/AdminPage.test.jsx`:

```jsx
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import AdminPage from './AdminPage'

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select:  vi.fn().mockReturnThis(),
      order:   vi.fn().mockReturnThis(),
      gte:     vi.fn().mockReturnThis(),
      lte:     vi.fn().mockReturnThis(),
      eq:      vi.fn().mockReturnThis(),
      ilike:   vi.fn().mockReturnThis(),
      range:   vi.fn().mockResolvedValue({ data: [], count: 0 }),
    })),
  },
}))

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    profile: { full_name: 'Program Director', role: 'admin' },
    signOut: vi.fn(),
  }),
}))

describe('AdminPage', () => {
  it('renders admin hero title', async () => {
    render(<MemoryRouter><AdminPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText(/All Match Meeting Logs/i)).toBeInTheDocument()
    })
  })

  it('renders filter bar', async () => {
    render(<MemoryRouter><AdminPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search by name/i)).toBeInTheDocument()
    })
  })

  it('shows total log count in hero', async () => {
    render(<MemoryRouter><AdminPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText('Total Logs')).toBeInTheDocument()
    })
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
npm test
```

Expected: FAIL — AdminPage stub doesn't have expected content.

- [ ] **Step 3: Implement AdminPage**

Write `src/pages/AdminPage.jsx`:

```jsx
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import Navbar from '../components/Navbar'
import AdminFilters from '../features/admin/AdminFilters'
import AdminTable from '../features/admin/AdminTable'
import { exportCsv } from '../features/admin/exportCsv'

const PAGE_SIZE   = 10
const EMPTY_FILTERS = { bigName: '', dateFrom: '', dateTo: '', meetingType: '' }

export default function AdminPage() {
  const [filters, setFilters]             = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [logs, setLogs]                   = useState([])
  const [totalCount, setTotalCount]       = useState(0)
  const [page, setPage]                   = useState(1)
  const [loading, setLoading]             = useState(true)

  const buildBaseQuery = useCallback((f) => {
    let q = supabase
      .from('meeting_logs')
      .select('*, profiles!big_id(full_name), littles(full_name)', { count: 'exact' })
      .order('date', { ascending: false })
    if (f.dateFrom)     q = q.gte('date', f.dateFrom)
    if (f.dateTo)       q = q.lte('date', f.dateTo)
    if (f.meetingType)  q = q.eq('meeting_type', f.meetingType)
    return q
  }, [])

  const fetchLogs = useCallback(async (f, p) => {
    setLoading(true)
    let bigIds = null

    // Two-step filter: resolve bigName to IDs first
    if (f.bigName) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id')
        .ilike('full_name', `%${f.bigName}%`)
      bigIds = profiles?.map(pr => pr.id) ?? []
      if (bigIds.length === 0) {
        setLogs([])
        setTotalCount(0)
        setLoading(false)
        return
      }
    }

    let q = buildBaseQuery(f)
    if (bigIds !== null) q = q.in('big_id', bigIds)

    const from = (p - 1) * PAGE_SIZE
    const { data, count } = await q.range(from, from + PAGE_SIZE - 1)
    setLogs(data ?? [])
    setTotalCount(count ?? 0)
    setLoading(false)
  }, [buildBaseQuery])

  useEffect(() => { fetchLogs(appliedFilters, page) }, [appliedFilters, page, fetchLogs])

  function handleApply() {
    setAppliedFilters(filters)
    setPage(1)
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setPage(1)
  }

  async function handleExport() {
    let bigIds = null
    if (appliedFilters.bigName) {
      const { data: profiles } = await supabase
        .from('profiles').select('id').ilike('full_name', `%${appliedFilters.bigName}%`)
      bigIds = profiles?.map(pr => pr.id) ?? []
    }
    let q = buildBaseQuery(appliedFilters)
    if (bigIds !== null) q = q.in('big_id', bigIds)
    const { data } = await q
    exportCsv(data ?? [])
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar adminBadge />

      {/* Hero */}
      <div className="bg-gradient-to-r from-gray-900 to-bbbs-blue px-6 sm:px-8 py-6 text-white flex justify-between items-center">
        <div>
          <p className="text-xs uppercase tracking-widest text-bbbs-orange font-bold mb-1.5">
            Admin Dashboard
          </p>
          <h1 className="text-xl font-extrabold">All Match Meeting Logs</h1>
          <p className="text-sm text-white/60 mt-1">Browse and filter logs across all active Bigs</p>
        </div>
        <div className="bg-bbbs-orange rounded-xl px-5 py-3 text-center flex-shrink-0 ml-4">
          <div className="text-3xl font-black leading-none">{totalCount}</div>
          <div className="text-xs text-white/80 mt-1">Total Logs</div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-7 space-y-5">
        <AdminFilters
          filters={filters}
          onChange={setFilters}
          onApply={handleApply}
          onClear={handleClear}
        />
        <AdminTable
          logs={logs}
          loading={loading}
          totalCount={totalCount}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onExport={handleExport}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all AdminPage tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/pages/AdminPage.jsx src/pages/AdminPage.test.jsx
git commit -m "feat: implement Admin View page"
```

---

## Task 12: Final Wiring + Smoke Check

**Files:**
- Modify: none (verify the app runs end-to-end)

- [ ] **Step 1: Run full test suite**

```bash
npm test
```

Expected: all tests passing (no failures).

- [ ] **Step 2: Start dev server and verify app loads**

```bash
npm run dev
```

Open `http://localhost:5173` — should render the Login page with logo area, tagline, and auth card.

- [ ] **Step 3: Verify page console has no errors**

Open browser DevTools → Console. Confirm no red errors on the Login page.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: complete BBBS Match Log Portal scaffold"
```

---

## Supabase Setup Checklist

After scaffolding, the user must complete these steps in Supabase:

1. **Create a Supabase project** at supabase.com → New project
2. **Run the Tab 5 SQL** in the SQL editor (Settings → SQL Editor)
3. **Run the supplemental profiles admin policy** (also in SQL editor):
   ```sql
   CREATE POLICY "profiles: admin reads all" ON profiles
     FOR SELECT USING (
       (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin'
     );
   ```
4. **Copy project credentials** from Settings → API:
   - Project URL → `VITE_SUPABASE_URL`
   - `anon` / `public` key → `VITE_SUPABASE_ANON_KEY`
5. **Update `.env`** with the real values
6. **Add a Little** — in Supabase Table Editor, insert a row into `littles` with `full_name` and the `assigned_big_id` of a registered Big
7. **Promote an admin** — in Table Editor, update a `profiles` row: set `role = 'admin'`
8. **Restart dev server** after updating `.env`
