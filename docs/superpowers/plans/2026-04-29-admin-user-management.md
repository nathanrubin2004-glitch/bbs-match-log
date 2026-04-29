# Admin User Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "User Management" section to `/admin` so admins can create Big accounts (via Edge Function), create Littles (direct DB insert), and view all Bigs with their assigned Littles.

**Architecture:** One new component `src/features/admin/UserManagement.jsx` contains all three sub-sections and owns the shared bigs list state. `AdminPage.jsx` imports and renders it below the existing `<AdminTable>`. Two prerequisite manual steps (Supabase SQL + Edge Function) must be completed before the UI is testable end-to-end.

**Tech Stack:** React 18, Vite, Tailwind CSS, Supabase JS v2, Vitest, React Testing Library

---

## Prerequisites (manual — do these before Task 1)

### Step P1: Run SQL in Supabase SQL editor

Open the Supabase dashboard → SQL Editor → paste and run:

```sql
-- Allow admin to read all profiles (for bigs dropdown + table)
-- Uses get_my_role() to avoid subquery recursion on the profiles table
CREATE POLICY "admin reads all profiles"
  ON profiles FOR SELECT
  USING (get_my_role() = 'admin');

-- Allow admin to insert littles
CREATE POLICY "admin inserts littles"
  ON littles FOR INSERT
  WITH CHECK (get_my_role() = 'admin');
```

### Step P2: Create the `create-big` Edge Function in Supabase dashboard

Open Supabase dashboard → Edge Functions → New Function → name it `create-big` → paste:

```ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const { full_name, email, password } = await req.json()
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    user_metadata: { full_name },
    email_confirm: true,
  })
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400 })
  return new Response(JSON.stringify({ user: data.user }), { status: 200 })
})
```

Deploy the function. The `SUPABASE_SERVICE_ROLE_KEY` secret is automatically injected by the Supabase runtime — no manual secret configuration needed.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `src/features/admin/UserManagement.jsx` | All three user-management sub-sections + shared bigs state |
| Create | `src/features/admin/__tests__/UserManagement.test.jsx` | Unit tests for all three sections |
| Modify | `src/pages/AdminPage.jsx` | Import + render `<UserManagement />` below `<AdminTable>` |

---

## Task 1: Write failing tests for `UserManagement`

**Files:**
- Create: `src/features/admin/__tests__/UserManagement.test.jsx`

- [ ] **Step 1.1: Create the test file**

```jsx
// src/features/admin/__tests__/UserManagement.test.jsx
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import UserManagement from '../UserManagement'

// Chainable Supabase mock factory
function makeChain(resolveWith) {
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue(resolveWith),
    insert: vi.fn().mockResolvedValue(resolveWith),
  }
  return chain
}

const mockInvoke = vi.fn()

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    functions: { invoke: mockInvoke },
  },
}))

import { supabase } from '../../../lib/supabase'

const BIGS = [
  { id: 'uuid-1', full_name: 'Alice Smith', email: 'alice@example.com', littles: [{ full_name: 'Tommy' }] },
  { id: 'uuid-2', full_name: 'Bob Jones',  email: 'bob@example.com',  littles: [] },
]

beforeEach(() => {
  vi.clearAllMocks()
  supabase.from.mockReturnValue(makeChain({ data: BIGS, error: null }))
})

describe('UserManagement', () => {
  describe('Bigs & Littles table', () => {
    it('renders a row per Big with their Little name', async () => {
      render(<UserManagement />)
      await waitFor(() => {
        expect(screen.getByText('Alice Smith')).toBeInTheDocument()
        expect(screen.getByText('Tommy')).toBeInTheDocument()
      })
    })

    it('shows "No Little assigned" when a Big has no Little', async () => {
      render(<UserManagement />)
      await waitFor(() => {
        expect(screen.getByText('No Little assigned')).toBeInTheDocument()
      })
    })
  })

  describe('Create Little form', () => {
    it('populates dropdown with Bigs', async () => {
      render(<UserManagement />)
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Alice Smith' })).toBeInTheDocument()
        expect(screen.getByRole('option', { name: 'Bob Jones' })).toBeInTheDocument()
      })
    })

    it('calls supabase insert and shows success message', async () => {
      supabase.from.mockImplementation((table) => {
        if (table === 'profiles') return makeChain({ data: BIGS, error: null })
        if (table === 'littles') return makeChain({ data: null, error: null })
        return makeChain({ data: [], error: null })
      })

      render(<UserManagement />)
      await waitFor(() => screen.getByRole('option', { name: 'Alice Smith' }))

      // Two "Full Name" inputs exist (Big form + Little form) — take index 1 for Little
      const [, littleNameInput] = screen.getAllByLabelText(/full name/i, { selector: 'input' })
      fireEvent.change(littleNameInput, { target: { value: 'Lily' } })
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'uuid-1' } })
      fireEvent.click(screen.getByRole('button', { name: /create little/i }))

      await waitFor(() => {
        expect(screen.getByText('Little created successfully.')).toBeInTheDocument()
      })
    })

    it('shows error message when insert fails', async () => {
      supabase.from.mockImplementation((table) => {
        if (table === 'profiles') return makeChain({ data: BIGS, error: null })
        if (table === 'littles') return makeChain({ data: null, error: { message: 'RLS violation' } })
        return makeChain({ data: [], error: null })
      })

      render(<UserManagement />)
      await waitFor(() => screen.getByRole('option', { name: 'Alice Smith' }))

      const [, littleNameInput] = screen.getAllByLabelText(/full name/i, { selector: 'input' })
      fireEvent.change(littleNameInput, { target: { value: 'Lily' } })
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'uuid-1' } })
      fireEvent.click(screen.getByRole('button', { name: /create little/i }))

      await waitFor(() => {
        expect(screen.getByText('RLS violation')).toBeInTheDocument()
      })
    })
  })

  describe('Create Big form', () => {
    it('calls the create-big edge function and shows success', async () => {
      mockInvoke.mockResolvedValue({ error: null })

      render(<UserManagement />)

      const inputs = screen.getAllByRole('textbox')
      // inputs[0] = Big full name, inputs[1] = email; password is type="password" not textbox
      fireEvent.change(inputs[0], { target: { value: 'Jane Doe' } })
      fireEvent.change(inputs[1], { target: { value: 'jane@example.com' } })
      // password input is not a "textbox" role
      const passwordInput = document.querySelector('input[type="password"]')
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      fireEvent.click(screen.getByRole('button', { name: /create big/i }))

      await waitFor(() => {
        expect(mockInvoke).toHaveBeenCalledWith('create-big', {
          body: { full_name: 'Jane Doe', email: 'jane@example.com', password: 'password123' },
        })
        expect(screen.getByText('Big created successfully.')).toBeInTheDocument()
      })
    })

    it('shows error message when edge function returns error', async () => {
      mockInvoke.mockResolvedValue({ error: { message: 'Email already registered' } })

      render(<UserManagement />)

      const inputs = screen.getAllByRole('textbox')
      fireEvent.change(inputs[0], { target: { value: 'Jane Doe' } })
      fireEvent.change(inputs[1], { target: { value: 'jane@example.com' } })
      const passwordInput = document.querySelector('input[type="password"]')
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      fireEvent.click(screen.getByRole('button', { name: /create big/i }))

      await waitFor(() => {
        expect(screen.getByText('Email already registered')).toBeInTheDocument()
      })
    })
  })
})
```

- [ ] **Step 1.2: Run tests — expect all to fail (component doesn't exist yet)**

```bash
cd /Users/nathanrubin/Desktop/BBBS && npm test -- --reporter=verbose src/features/admin/__tests__/UserManagement.test.jsx
```

Expected: all tests fail with "Cannot find module '../UserManagement'"

---

## Task 2: Implement `UserManagement.jsx`

**Files:**
- Create: `src/features/admin/UserManagement.jsx`

- [ ] **Step 2.1: Create the component**

```jsx
// src/features/admin/UserManagement.jsx
import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase'

function CreateBigForm() {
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
      setStatus({ type: 'error', message: error.message })
    } else {
      setStatus({ type: 'success', message: 'Big created successfully.' })
      setForm({ full_name: '', email: '', password: '' })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
          <input
            type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
          <input
            type="email" required value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
          <input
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
          <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
          <input
            type="text" required value={form.full_name}
            onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-bbbs-blue"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Assign to Big</label>
          <select required value={form.assigned_big_id}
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

  const fetchBigs = useCallback(async () => {
    setBigsLoading(true)
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, littles(full_name)')
      .eq('role', 'big')
      .order('full_name')
    setBigs(data ?? [])
    setBigsLoading(false)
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
          <CreateBigForm />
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
        {bigsLoading
          ? <div className="text-center py-10 text-gray-400 text-sm">Loading…</div>
          : <BigsLittlesTable bigs={bigs} />
        }
      </div>
    </div>
  )
}
```

- [ ] **Step 2.2: Run tests — expect all to pass**

```bash
cd /Users/nathanrubin/Desktop/BBBS && npm test -- --reporter=verbose src/features/admin/__tests__/UserManagement.test.jsx
```

Expected: all 6 tests pass

- [ ] **Step 2.3: Commit**

```bash
git add src/features/admin/UserManagement.jsx src/features/admin/__tests__/UserManagement.test.jsx
git commit -m "feat: add UserManagement component with create Big, create Little, and Bigs & Littles table"
```

---

## Task 3: Wire `UserManagement` into `AdminPage`

**Files:**
- Modify: `src/pages/AdminPage.jsx`

- [ ] **Step 3.1: Add the import at the top of AdminPage.jsx (after the existing imports)**

In `src/pages/AdminPage.jsx`, add after line 6:

```jsx
import UserManagement from '../features/admin/UserManagement'
```

- [ ] **Step 3.2: Render `<UserManagement />` below `<AdminTable />`**

The existing JSX block at the bottom of `AdminPage.jsx` (inside the `<div className="flex-1 max-w-6xl ...">`) currently ends with `<AdminTable ... />`. Add `<UserManagement />` after it and a divider heading:

Replace the inner `<div className="flex-1 max-w-6xl w-full mx-auto px-4 py-7 space-y-5">` contents with:

```jsx
<AdminFilters filters={filters} onChange={setFilters}
  onApply={() => { setApplied(filters); setPage(1) }}
  onClear={() => { setFilters(EMPTY); setApplied(EMPTY); setPage(1) }} />
<AdminTable logs={logs} loading={loading} totalCount={totalCount}
  page={page} pageSize={PAGE_SIZE} onPageChange={setPage} onExport={handleExport} />
<div className="border-t border-gray-200 pt-7">
  <UserManagement />
</div>
```

- [ ] **Step 3.3: Run the full test suite to confirm no regressions**

```bash
cd /Users/nathanrubin/Desktop/BBBS && npm test
```

Expected: all tests pass

- [ ] **Step 3.4: Start the dev server and verify visually**

```bash
cd /Users/nathanrubin/Desktop/BBBS && npm run dev
```

Open `http://localhost:5173`, sign in as an admin, navigate to `/admin`. Verify:
- Meeting logs table is still at the top with filters and pagination
- "User Management" heading appears below the table
- Three cards visible: "Create a Big", "Create a Little", "Bigs & Their Littles"
- "Assign to Big" dropdown in Create Little is populated with existing Bigs
- Bigs & Littles table shows all Bigs with correct Little assignments

- [ ] **Step 3.5: Commit**

```bash
git add src/pages/AdminPage.jsx
git commit -m "feat: wire UserManagement section into AdminPage below meeting logs"
```
