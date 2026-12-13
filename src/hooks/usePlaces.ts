import { useCallback, useEffect, useState } from 'react'
import type { Place } from '../types'
import {
  getPlaces as apiGetPlaces,
  createPlace as apiCreatePlace,
  updatePlace as apiUpdatePlace,
  deletePlace as apiDeletePlace,
} from '../lib/api/places'
import { isNotFoundError } from '../lib/api/places'

const STORAGE_KEY = 'hipster-map:v1'

/**
 * Read places that exist in localStorage (v1 key).
 * These are client-only places that haven't been synced to the server yet.
 * Returns only valid-place-shaped objects.
 */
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

export function usePlaces(userId: string | null) {
  const [places, setPlaces] = useState<Place[]>(() => {
    // On initial mount, seed from localStorage so the UI isn't blank while loading.
    const local = loadLocalPlaces()
    if (userId) {
      // If we have a userId, local v1 items are orphaned (no userId).
      return []
    }
    return local
  })

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Sync: read from server when userId changes.
  useEffect(() => {
    if (!userId) {
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setError(null)

    const fetchPlaces = async () => {
      try {
        const data = await apiGetPlaces()
        if (!cancelled) {
          setPlaces(data)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          if (isNotFoundError(err)) {
            setPlaces([])
            setError(null)
          } else {
            setError(err instanceof Error ? err.message : 'Failed to load places')
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchPlaces()
    return () => {
      cancelled = true
    }
  }, [userId])

  // Persist to localStorage whenever places change (keep offline snapshot).
  useEffect(() => {
    if (!userId) {
      // Without userId, store everything locally for v1 backward compat.
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(places))
      } catch {
        // storage full or unavailable
      }
    }
  }, [places, userId])

  const addPlace = useCallback(
    (name: string, note: string, lat: number, lng: number): Promise<Place> => {
      if (!userId) {
        // Fallback: client-only mode (v1).
        const now = new Date().toISOString()
        const place: Place = {
          id: crypto.randomUUID(),
          userId: '',
          name: name.trim(),
          note: note.trim(),
          lat,
          lng,
          createdAt: now,
          updatedAt: now,
        }
        setPlaces((prev) => [...prev, place])
        return Promise.resolve(place)
      }

      return apiCreatePlace({ name: name.trim(), note: note.trim(), lat, lng }).then(
        (serverPlace) => {
          setPlaces((prev) => [...prev, serverPlace])
          return serverPlace
        },
      )
    },
    [userId],
  )

  const updatePlace = useCallback(
    (id: string, name: string, note: string) => {
      if (!userId) {
        // Client-only update.
        setPlaces((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name: name.trim(),
                  note: note.trim(),
                  updatedAt: new Date().toISOString(),
                }
              : p,
          ),
        )
        return Promise.resolve()
      }

      return apiUpdatePlace(id, { name: name.trim(), note: note.trim() }).then(
        (serverPlace) => {
          setPlaces((prev) => prev.map((p) => (p.id === id ? serverPlace : p)))
        },
      )
    },
    [userId],
  )

  const removePlace = useCallback(
    (id: string) => {
      if (!userId) {
        setPlaces((prev) => prev.filter((p) => p.id !== id))
        return Promise.resolve()
      }

      return apiDeletePlace(id).then(() => {
        setPlaces((prev) => prev.filter((p) => p.id !== id))
      })
    },
    [userId],
  )

  return { places, isLoading, error, addPlace, updatePlace, removePlace }
}
