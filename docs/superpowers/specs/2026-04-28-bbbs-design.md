# BBBS Match Log Portal — Design Spec
**Date:** 2026-04-28  
**Status:** Approved  
**Stack:** Vite + React + Tailwind CSS + Supabase JS client + React Router

---

## 1. Purpose

A web portal for Big Brothers Big Sisters program staff and volunteers ("Bigs") to log and review mentorship meeting activity. Bigs submit a meeting log after each session; program administrators see all logs across all matches with filters and CSV export.

Tone: warm, trustworthy, nonprofit — not corporate.  
Brand: navy blue (`#003087`) + orange (`#F37021`), BBBS logo (`/bbbs-logo.png`).

---

## 2. User Roles

| Role | Access |
|------|--------|
| `big` (default) | Login, Dashboard (own logs only), Mobile log form |
| `admin` | Login, Admin View (all logs, filters, export) |

Role is stored in `profiles.role`. After login the app checks this field and routes accordingly:
- `big` → `/dashboard`
- `admin` → `/admin`

---

## 3. Pages & Routing

```
/                 → redirect to /login
/login            → Login / Register page (public)
/dashboard        → Big's Dashboard (protected: authenticated only)
/admin            → Admin View (protected: authenticated + role=admin only)
```

**Route protection rules:**
- Unauthenticated user hits `/dashboard` or `/admin` → redirect to `/login`
- Authenticated `big` hits `/admin` → redirect to `/dashboard`
- After successful login, check `profiles.role` and navigate to the appropriate route

---

## 4. Pages

### 4.1 Login / Register (`/login`)

Single card with two tabs: **Sign In** and **Create Account**. No page reload on tab switch — React state toggles between panes.

**Sign In pane:**
- Email input
- Password input
- "Forgot password?" link (Supabase `resetPasswordForEmail`)
- "Sign In" button → calls `supabase.auth.signInWithPassword`

**Create Account pane:**
- Full Name (required) — saved to `profiles.full_name` via signup metadata
- Email (required)
- Password (required, min 8 chars)
- "Create Account" button → calls `supabase.auth.signUp` with `{ data: { full_name } }`

**Logo placement:** BBBS logo (`bbbs-logo.png`) centered above the card and in the top-left navbar. On mobile, navbar logo scales down but stays visible.

**Post-auth redirect:** On sign-in success, fetch `profiles.role` for the user, then redirect:
- `'big'` → `/dashboard`
- `'admin'` → `/admin`

---

### 4.2 Big's Dashboard (`/dashboard`)

**Navbar:** Logo left, user's full name + Sign Out right.

**Hero banner (navy gradient):**
- Greeting: "Welcome back, [full_name]"
- Little's name: pulled from `littles WHERE assigned_big_id = auth.uid()`
- Stats chips: Total Meetings, This Month, Total Hours

**Log a New Meeting form:**
- Date picker (required)
- Duration dropdown in minutes: 30, 60, 90, 120, 150, 180, 180+ (required)
- Meeting type — pill selector, single-select, options: `In-Person`, `Outing / Activity`, `Virtual`, `School Visit`, `Community Event` (required)
- Notes textarea (optional)
- "Save Meeting Log" button → `INSERT INTO meeting_logs` with `big_id = auth.uid()` and `little_id` resolved from the Big's assigned Little

**Meeting History table** (below form):
- Columns: Date, Little, Duration, Type, Notes Preview
- Sorted newest-first
- Only rows where `big_id = auth.uid()` — enforced by Supabase RLS
- Notes preview: truncate at ~60 chars with ellipsis

---

### 4.3 Mobile Log Form

Not a separate route — the Dashboard's log form is the same component rendered responsively. On mobile breakpoints:
- Duration field renders as **tap chips** (30m / 1h / 1.5h / 2h / 3h+) instead of a dropdown
- Meeting type renders as a **2-column icon grid** instead of pills
- All text inputs use `font-size: 16px` to prevent iOS auto-zoom
- Submit button is full-width and sticky at the bottom of the viewport
- Tap targets are ≥ 48px

Implementation: Tailwind responsive prefixes (`sm:`, `md:`) handle the desktop/mobile split within the same component.

---

### 4.4 Admin View (`/admin`)

**Navbar:** Logo left, "ADMIN" badge, user name, Sign Out right.

**Hero banner (dark navy gradient):**
- Title: "All Match Meeting Logs"
- Orange badge showing total log count (aggregation query)

**Filter bar:**
- Big's Name text search (case-insensitive `ilike`)
- Date From / Date To date pickers
- Meeting Type dropdown (all types + "All")
- Apply Filters / Clear buttons

**Meeting Logs table:**
- Columns: Big (with avatar initials), Little, Date ↓, Duration, Type, Notes Preview
- Date column sorted newest-first by default; column header click re-sorts
- Pagination: 10 rows per page, client-side pagination controls
- "Export CSV" button — fetches all matching rows (bypasses pagination) and triggers browser download

**Access control:** React Router guard checks `profiles.role === 'admin'` before rendering. Non-admins are redirected to `/dashboard`. Supabase RLS has a separate `admin sees all` policy so the query returns all rows when the user is an admin.

---

## 5. Database Schema

Three tables. All with RLS enabled.

### `profiles`
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | References `auth.users(id)` |
| `full_name` | TEXT NOT NULL | Set at signup from `raw_user_meta_data` |
| `email` | TEXT NOT NULL UNIQUE | Mirrors auth.users email |
| `role` | TEXT DEFAULT 'big' | Enum check: `'big'` or `'admin'` |
| `created_at` | TIMESTAMPTZ | Default `now()` |

Auto-created by DB trigger `on_auth_user_created` on `auth.users INSERT`.

### `littles`
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | `gen_random_uuid()` |
| `full_name` | TEXT NOT NULL | Child's display name |
| `assigned_big_id` | UUID NOT NULL | FK → `profiles(id)` |
| `created_at` | TIMESTAMPTZ | Default `now()` |

Managed by program staff directly in Supabase (not via the app UI).

### `meeting_logs`
| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | `gen_random_uuid()` |
| `big_id` | UUID NOT NULL | FK → `profiles(id)` |
| `little_id` | UUID NOT NULL | FK → `littles(id)` |
| `date` | DATE NOT NULL | |
| `duration_minutes` | INTEGER NOT NULL | Check > 0; chips map to 30/60/90/120/150/180 |
| `meeting_type` | TEXT NOT NULL | Enum check (5 values) |
| `notes` | TEXT | Nullable |
| `created_at` | TIMESTAMPTZ | Default `now()` |

### RLS Policies
| Table | Policy | Rule |
|-------|--------|------|
| profiles | own row | `id = auth.uid()` |
| littles | big sees own | `assigned_big_id = auth.uid()` OR role = admin |
| meeting_logs | big sees own | `big_id = auth.uid()` |
| meeting_logs | big can insert | `big_id = auth.uid()` |
| meeting_logs | admin sees all | role = admin |

---

## 6. Architecture

```
src/
  main.jsx              # Vite entry, wraps app in BrowserRouter
  App.jsx               # Route definitions + auth listener
  lib/
    supabase.js         # createClient singleton
  contexts/
    AuthContext.jsx     # session + profile state, provided at root
  components/
    Navbar.jsx          # shared navbar with logo
    ProtectedRoute.jsx  # redirects unauthenticated users
    AdminRoute.jsx      # redirects non-admins
  pages/
    LoginPage.jsx       # /login — Sign In + Create Account
    DashboardPage.jsx   # /dashboard — hero + form + history
    AdminPage.jsx       # /admin — filters + table + export
  features/
    log-form/
      LogForm.jsx       # shared form component (responsive)
      MeetingTypePicker.jsx
      DurationPicker.jsx
    meeting-history/
      MeetingHistory.jsx
      MeetingRow.jsx
    admin/
      AdminFilters.jsx
      AdminTable.jsx
      exportCsv.js
```

**State management:** React Context (`AuthContext`) holds `session`, `profile`, and `little`. No external state library needed for this scope.

**Supabase calls:** All in component files using the singleton client from `lib/supabase.js`. No API layer abstraction — the data layer is simple enough that a service layer would be premature.

---

## 7. Supabase Integration Points

| Action | Supabase call |
|--------|--------------|
| Sign in | `supabase.auth.signInWithPassword` |
| Register | `supabase.auth.signUp({ data: { full_name } })` |
| Get current user profile | `supabase.from('profiles').select('*').eq('id', uid).single()` |
| Get assigned Little | `supabase.from('littles').select('*').eq('assigned_big_id', uid).single()` |
| Submit log | `supabase.from('meeting_logs').insert({...})` |
| Fetch own logs | `supabase.from('meeting_logs').select('*, littles(full_name)').eq('big_id', uid).order('date', { ascending: false })` |
| Admin fetch all logs | Same select, no `.eq()` filter — RLS allows admin to see all |
| Admin filter | Chain `.ilike()`, `.gte()`, `.lte()`, `.eq()` on the query |
| Auth state change | `supabase.auth.onAuthStateChange` in `AuthContext` |

---

## 8. Styling

- Tailwind CSS utility classes throughout
- Custom color tokens in `tailwind.config.js`: `bbbs-blue: '#003087'`, `bbbs-orange: '#F37021'`
- No component library — styled with Tailwind only
- Responsive breakpoints: mobile-first, `sm:` (640px) and `md:` (768px) for desktop layouts
- Logo: `<img src="/bbbs-logo.png">` — file lives at `public/bbbs-logo.png`

---

## 9. Environment Variables

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Set in `.env` at project root. `.env` is gitignored.

---

## 10. Out of Scope

- Password reset flow (link exists; email handled by Supabase)
- Little management UI (admins manage littles directly in Supabase dashboard)
- Match coordinator role (just Big and Admin for now)
- Email notifications
- Photo uploads
