# Admin User Management — Design Spec
**Date:** 2026-04-29
**Status:** Approved
**Parent spec:** `2026-04-28-bbbs-design.md`

---

## 1. Purpose

Add a "User Management" section to the existing `/admin` page so admins can create Big accounts, create Littles, and view all Bigs with their assigned Littles — without leaving the app or touching the Supabase dashboard.

---

## 2. Scope

This extends the approved BBBS design spec. Everything above the new section (meeting log filters, table, export) is unchanged.

---

## 3. Architecture

One new component — `src/features/admin/UserManagement.jsx` — is imported into `AdminPage.jsx` and rendered below the existing `<AdminTable>`. No other source files change except that single import + JSX line in `AdminPage.jsx`.

```
src/features/admin/
  AdminFilters.jsx   (unchanged)
  AdminTable.jsx     (unchanged)
  exportCsv.js       (unchanged)
  UserManagement.jsx (new)
```

---

## 4. Sections

### 4.1 Create a Big

**Fields:** Full Name (text), Email (text), Password (password input)
**Button:** "Create Big"

**Flow:**
1. Admin submits the form.
2. Frontend calls `supabase.functions.invoke('create-big', { body: { full_name, email, password } })`.
3. The Edge Function (see §6) uses the service role key server-side to call `supabase.auth.admin.createUser` with `email_confirm: true`. The existing DB trigger creates the `profiles` row automatically with `role = 'big'`.
4. Success: green inline message "Big created successfully.", form clears.
5. Error: red inline message with the error string from the function response.

---

### 4.2 Create a Little

**Fields:** Full Name (text), Assign to Big (dropdown)
**Button:** "Create Little"

**Dropdown population:** On mount, fetch `profiles` where `role = 'big'` ordered by `full_name`. Each option label is the Big's full name; value is their UUID.

**Flow:**
1. Admin fills form and submits.
2. Frontend calls `supabase.from('littles').insert({ full_name, assigned_big_id })` directly (anon client — admin is authenticated and the INSERT policy allows it).
3. Success: green inline message "Little created successfully.", form clears, Bigs & Littles table refreshes.
4. Error: red inline message.

---

### 4.3 Bigs & Their Littles Table

**Columns:** Big Name | Big Email | Assigned Little
**Fetch:** `supabase.from('profiles').select('id, full_name, email, littles(full_name)').eq('role', 'big').order('full_name')`
**Empty little:** show "No Little assigned" in muted text.
**Refresh triggers:** on mount, and after a successful Create Little submission.

---

## 5. Required SQL (run in Supabase SQL editor)

```sql
-- Allow admin to read all profiles (for dropdown + bigs table)
-- Uses get_my_role() to avoid subquery recursion on the profiles table
CREATE POLICY "admin reads all profiles"
  ON profiles FOR SELECT
  USING (get_my_role() = 'admin');

-- Allow admin to insert littles
CREATE POLICY "admin inserts littles"
  ON littles FOR INSERT
  WITH CHECK (get_my_role() = 'admin');
```

---

## 6. Edge Function — `create-big`

Deploy by pasting the following into the Supabase dashboard → Edge Functions → New function named `create-big`. No Supabase CLI required. The `SUPABASE_SERVICE_ROLE_KEY` secret is automatically available in the Edge Function runtime.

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

---

## 7. Styling

Follows existing admin page conventions: `bg-white rounded-xl shadow-sm` cards, Tailwind form inputs matching the existing filter bar style, `bbbs-blue` / `bbbs-orange` accent colors for buttons and success states.

---

## 8. Out of Scope

- Edit or delete Bigs / Littles
- Reassigning a Little to a different Big
- Admin creating other admin accounts
