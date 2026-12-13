/**
 * Map a Supabase places row to the internal Place type.
 *
 * Used by usePlaces and places.ts — centralised here to avoid duplication.
 */
import type { Place } from '../types.ts'

export function placeRowToPlace(row: {
  id: string
  user_id: string
  name: string
  note: string
  lat: number
  lng: number
  created_at: string
  updated_at: string
}): Place {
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
