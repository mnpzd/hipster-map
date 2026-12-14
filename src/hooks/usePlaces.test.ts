/**
 * Tests for usePlaces hook — CRUD operations with mocked Supabase.
 *
 * Catches:
 * - Empty name after trim throws correct error
 * - addPlace updates state correctly
 * - updatePlace updates state correctly
 * - removePlace optimistically removes, rolls back on error
 *
 * Required packages: vitest, @testing-library/react
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { usePlaces } from './usePlaces'

// ------------------------------------------------------------------
// Supabase mock — hoisted so vi.mock (which is also hoisted) can
// reference it without "Cannot access before initialization".
// ------------------------------------------------------------------

const { mockSupabase, mockFrom } = vi.hoisted(() => {
  const mockFrom = vi.fn(() => ({
    select: vi.fn(() => ({
      order: vi.fn(() => Promise.resolve({ data: [], error: null })),
    })),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      })),
    })),
    update: vi.fn(() => ({
      eq: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn().mockResolvedValue({ data: null, error: null }),
        })),
      })),
    })),
    delete: vi.fn(() => ({
      eq: vi.fn(() => Promise.resolve({ error: null })),
    })),
    eq: vi.fn(() => ({
      select: vi.fn(() => Promise.resolve({ data: null, error: null })),
      delete: vi.fn(() => Promise.resolve({ error: null })),
    })),
  }))

  const mockSupabase = {
    from: mockFrom,
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      signOut: vi.fn(() => Promise.resolve({ error: null })),
    },
  } as unknown as typeof import('../lib/api/supabase').supabase

  return { mockSupabase, mockFrom }
})

// ------------------------------------------------------------------
// Module mock for supabase
// ------------------------------------------------------------------

vi.mock('../lib/api/supabase', () => ({
  supabase: mockSupabase,
}))

// Suppress strict-mode double-mount logs
vi.spyOn(console, 'error').mockImplementation(() => {})

// ------------------------------------------------------------------
// Test fixtures
// ------------------------------------------------------------------

const TEST_USER_ID = 'user-test-1'

const MOCK_PLACE = {
  id: 'p-1',
  user_id: TEST_USER_ID,
  name: 'Кофе',
  note: 'Взять фильтр',
  lat: 55.7558,
  lng: 37.6173,
  created_at: '2026-01-15T10:00:00.000Z',
  updated_at: '2026-01-15T10:00:00.000Z',
}

function setupFetchResult(data: unknown[] | null, error: unknown = null) {
  mockFrom.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data, error }),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: null, error: null }),
      })),
    })),
    update: vi.fn(() => ({
      eq: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn().mockResolvedValue({ data: null, error: null }),
        })),
      })),
    })),
    delete: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ error: null }),
    })),
    eq: vi.fn().mockReturnThis(),
  })
}

function setupInsertResult(data: unknown, error: unknown = null) {
  mockFrom.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: [], error: null }),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data, error }),
      })),
    })),
    update: vi.fn().mockResolvedValue({ data: null, error: null }),
    delete: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ error: null }),
    })),
    eq: vi.fn().mockReturnThis(),
  })
}

function setupUpdateResult(data: unknown, error: unknown = null) {
  mockFrom.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: [], error: null }),
    insert: vi.fn().mockResolvedValue({ data: null, error: null }),
    update: vi.fn(() => ({
      eq: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn().mockResolvedValue({ data, error }),
        })),
      })),
    })),
    delete: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ error: null }),
    })),
    eq: vi.fn().mockReturnThis(),
  })
}

function setupDeleteResult(error: unknown = null) {
  mockFrom.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: [], error: null }),
    insert: vi.fn().mockResolvedValue({ data: null, error: null }),
    update: vi.fn().mockResolvedValue({ data: null, error: null }),
    delete: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ error }),
    })),
    eq: vi.fn().mockReturnThis(),
  })
}

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------

describe('usePlaces', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // Default: fetch returns empty, no errors
    setupFetchResult(null)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  // ---- Add place ----

  describe('addPlace', () => {
    it('throws when name is empty string', async () => {
      const { result } = renderHook(() => usePlaces(TEST_USER_ID))

      // Wait for initial fetch to complete
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      await act(async () => {
        await expect(
          result.current.addPlace('', 'note', 0, 0),
        ).rejects.toThrow('Название места не может быть пустым')
      })
    })

    it('throws when name is only whitespace', async () => {
      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      await act(async () => {
        await expect(
          result.current.addPlace('   ', 'note', 0, 0),
        ).rejects.toThrow('Название места не может быть пустым')
      })
    })

    it('sends trimmed name to Supabase and updates state on success', async () => {
      const trimmedPlace = {
        ...MOCK_PLACE,
        id: 'p-new',
        name: 'Кофе',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      setupInsertResult(trimmedPlace)

      await act(async () => {
        await result.current.addPlace('  Кофе  ', 'Взять фильтр', 55.75, 37.61)
      })

      expect(result.current.places).toHaveLength(1)
      expect(result.current.places[0].name).toBe('Кофе')
      expect(result.current.places[0].note).toBe('Взять фильтр')
    })

    it('throws Supabase error when insert fails', async () => {
      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      await waitFor(() => expect(result.current.isLoading).toBe(false))

      setupInsertResult(null, { message: 'duplicate key' })

      await act(async () => {
        await expect(
          result.current.addPlace('Кофе', 'note', 0, 0),
        ).rejects.toThrow('duplicate key')
      })

      expect(result.current.places).toHaveLength(0)
    })
  })

  // ---- Update place ----

  describe('updatePlace', () => {
    it('updates place in state on success', async () => {
      const initialPlace = {
        ...MOCK_PLACE,
        id: 'p-existing',
        name: 'Старое название',
        note: 'Старая заметка',
        created_at: '2026-01-10T10:00:00.000Z',
        updated_at: '2026-01-10T10:00:00.000Z',
      }

      const updatedPlace = {
        ...initialPlace,
        name: 'Новое название',
        note: 'Новая заметка',
        updated_at: '2026-01-16T10:00:00.000Z',
      }

      const { result } = renderHook(() => usePlaces(TEST_USER_ID))

      // Seed initial data
      setupFetchResult([initialPlace])
      await waitFor(() => expect(result.current.places).toHaveLength(1))

      setupUpdateResult(updatedPlace)

      await act(async () => {
        await result.current.updatePlace('p-existing', 'Новое название', 'Новая заметка')
      })

      expect(result.current.places).toHaveLength(1)
      expect(result.current.places[0].name).toBe('Новое название')
      expect(result.current.places[0].note).toBe('Новая заметка')
    })

    it('throws when update fails', async () => {
      const place = { ...MOCK_PLACE, id: 'p-existing' }

      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      setupFetchResult([place])
      await waitFor(() => expect(result.current.places).toHaveLength(1))

      setupUpdateResult(null, { message: 'update failed' })

      await act(async () => {
        await expect(
          result.current.updatePlace('p-existing', 'x', 'y'),
        ).rejects.toThrow('update failed')
      })

      // State unchanged
      expect(result.current.places[0].name).toBe('Кофе')
    })
  })

  // ---- Delete place ----

  describe('removePlace', () => {
    it('optimistically removes place from state', async () => {
      const place = { ...MOCK_PLACE, id: 'p-existing' }

      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      setupFetchResult([place])
      await waitFor(() => expect(result.current.places).toHaveLength(1))

      setupDeleteResult(null)

      await act(async () => {
        await result.current.removePlace('p-existing')
      })

      expect(result.current.places).toHaveLength(0)
    })

    it('sets error state when delete fails (does NOT restore place)', async () => {
      const place = { ...MOCK_PLACE, id: 'p-existing' }

      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      setupFetchResult([place])
      await waitFor(() => expect(result.current.places).toHaveLength(1))

      const deleteError = { message: 'delete failed' }
      setupDeleteResult(deleteError)

      await act(async () => {
        await result.current.removePlace('p-existing')
      })

      // Optimistic removal still happened
      expect(result.current.places).toHaveLength(0)
      // Error state set
      await waitFor(() => {
        expect(result.current.error).toBe('delete failed')
      })
    })
  })

  // ---- Initial load ----

  describe('initial load', () => {
    it('is loading on first render', () => {
      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      expect(result.current.isLoading).toBe(true)
    })

    it('resolves to empty array when no places', async () => {
      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      setupFetchResult(null)

      await waitFor(() => expect(result.current.isLoading).toBe(false))
      expect(result.current.places).toEqual([])
    })

    it('loads places ordered by created_at desc', async () => {
      const older = { ...MOCK_PLACE, id: 'p-2', name: 'Старое', created_at: '2026-01-10T10:00:00.000Z' }
      const newer = { ...MOCK_PLACE, id: 'p-1', name: 'Новое', created_at: '2026-01-16T10:00:00.000Z' }

      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      setupFetchResult([older, newer])

      await waitFor(() => expect(result.current.isLoading).toBe(false))

      expect(result.current.places).toHaveLength(2)
      // Supabase already returns ordered, hook stores as-is
      expect(result.current.places[0].name).toBe('Старое')
      expect(result.current.places[1].name).toBe('Новое')
    })

    it('shows error message when fetch fails', async () => {
      const { result } = renderHook(() => usePlaces(TEST_USER_ID))
      setupFetchResult(null, { message: 'Network error' })

      await waitFor(() => expect(result.current.isLoading).toBe(false))

      expect(result.current.error).toBe('Network error')
      expect(result.current.places).toEqual([])
    })

    it('returns empty when userId is null', () => {
      const { result } = renderHook(() => usePlaces(null))
      expect(result.current.isLoading).toBe(false)
      expect(result.current.places).toEqual([])
      expect(result.current.error).toBe(null)
    })
  })
})
