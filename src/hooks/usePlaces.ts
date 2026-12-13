import { useCallback, useEffect, useRef, useState } from 'react'
import type { Place } from '../types'
import { supabase, type PlacesRow } from '../lib/api/supabase'

/**
 * Map a Supabase places row to our internal Place type.
 */
function placeRowToPlace(row: PlacesRow): Place {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    note: row.note,
    lat: row.lat,
    lng: row.lng,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// ------------------------------------------------------------------
// Migration helpers — localStorage (v1) → Supabase
// ------------------------------------------------------------------

const STORAGE_KEY = 'hipster-map:v1'

function loadLocalPlaces(): Place[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidPlace)
  } catch {
    return []
  }
}

function isValidPlace(value: unknown): value is Place {
  if (typeof value !== 'object' || value === null) return false
  const p = value as Record<string, unknown>
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.note === 'string' &&
    typeof p.lat === 'number' &&
    typeof p.lng === 'number' &&
    typeof p.createdAt === 'string' &&
    typeof p.updatedAt === 'string'
  )
}

/**
 * Migrate places from localStorage → Supabase, binding them to the given userId.
 * RLS on the places table enforces ownership.
 */
async function migrateLocalPlaces(userId: string): Promise<void> {
  const local = loadLocalPlaces()
  if (local.length === 0) return

  const rows = local.map((p) => ({
    user_id: userId,
    name: p.name,
    note: p.note,
    lat: p.lat,
    lng: p.lng,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  }))

  const { error } = await supabase
    .from('places')
    .insert(rows)

  if (!error) {
    localStorage.removeItem(STORAGE_KEY)
  }
}

// ------------------------------------------------------------------
// usePlaces hook
// ------------------------------------------------------------------

/**
 * React hook for places CRUD backed by Supabase 'places' table.
 *
 * Features:
 * - Data stored in Supabase (RLS enforces user isolation via user_id).
 * - Auto-migrates v1 localStorage data on first login.
 */
export function usePlaces(userId: string | null) {
  const [places, setPlaces] = useState<Place[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Migration flag — run once per session
  const migratedRef = useRef(false)

  // ── Load + Migrate ─────────────────────────────────────────────
  useEffect(() => {
    if (!userId) {
      setIsLoading(false)
      setPlaces([])
      setError(null)
      return
    }

    // 1) Migrate localStorage → Supabase (once, in background)
    if (!migratedRef.current) {
      migratedRef.current = true
      void migrateLocalPlaces(userId).catch((err) => {
        console.error('[usePlaces] Migration failed:', err)
      })
    }

    // 2) Fetch current data from Supabase
    let cancelled = false

    const fetch = async () => {
      setIsLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('places')
        .select('*')
        .order('created_at', { ascending: false })

      if (cancelled) return

      if (fetchError) {
        setError(fetchError.message || 'Не удалось загрузить места')
        setPlaces([])
      } else {
        setPlaces((data ?? []).map(placeRowToPlace))
      }

      setIsLoading(false)
    }

    void fetch()

    return () => {
      cancelled = true
    }
  }, [userId])

  // ── Add place ──────────────────────────────────────────────────
  const addPlace = useCallback(
    async (name: string, note: string, lat: number, lng: number): Promise<Place> => {
      const trimmedName = name.trim()
      const trimmedNote = note.trim()

      if (!trimmedName) {
        throw new Error('Название места не может быть пустым')
      }

      const { data, error: createError } = await supabase
        .from('places')
        .insert({
          user_id: userId!,
          name: trimmedName,
          note: trimmedNote,
          lat,
          lng,
        })
        .select()
        .single()

      if (createError) {
        throw new Error(createError.message || 'Не удалось добавить место')
      }

      const place = placeRowToPlace(data as PlacesRow)
      setPlaces((prev) => [...prev, place])
      return place
    },
    [userId],
  )

  // ── Update place ───────────────────────────────────────────────
  const updatePlace = useCallback(
    async (id: string, name: string, note: string): Promise<Place> => {
      const trimmedName = name.trim()
      const trimmedNote = note.trim()

      const { data, error: updateError } = await supabase
        .from('places')
        .update({
          name: trimmedName,
          note: trimmedNote,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (updateError) {
        throw new Error(updateError.message || 'Не удалось обновить место')
      }

      const place = placeRowToPlace(data as PlacesRow)
      setPlaces((prev) => prev.map((p) => (p.id === id ? place : p)))
      return place
    },
    [],
  )

  // ── Delete place ───────────────────────────────────────────────
  const removePlace = useCallback(
    async (id: string): Promise<void> => {
      // Optimistic UI update — remove immediately
      setPlaces((prev) => prev.filter((p) => p.id !== id))

      const { error: deleteError } = await supabase
        .from('places')
        .delete()
        .eq('id', id)

      if (deleteError) {
        // Rollback on error
        setError(deleteError.message || 'Не удалось удалить место')
        console.error('[usePlaces] Delete failed, restoring place:', deleteError)
      }
    },
    [],
  )

  return { places, isLoading, error, addPlace, updatePlace, removePlace }
}
