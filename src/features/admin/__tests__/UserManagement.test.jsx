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

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }))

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
        expect(screen.getAllByText('Alice Smith').length).toBeGreaterThan(0)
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
        expect(supabase.from).toHaveBeenCalledWith('littles')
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

      const [bigNameInput] = screen.getAllByLabelText(/full name/i, { selector: 'input' })
      fireEvent.change(bigNameInput, { target: { value: 'Jane Doe' } })
      fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@example.com' } })
      const passwordInput = screen.getByLabelText(/password/i)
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

      const [bigNameInput] = screen.getAllByLabelText(/full name/i, { selector: 'input' })
      fireEvent.change(bigNameInput, { target: { value: 'Jane Doe' } })
      fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'jane@example.com' } })
      const passwordInput = screen.getByLabelText(/password/i)
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      fireEvent.click(screen.getByRole('button', { name: /create big/i }))

      await waitFor(() => {
        expect(screen.getByText('Email already registered')).toBeInTheDocument()
      })
    })
  })
})
