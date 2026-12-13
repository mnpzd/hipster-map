import { supabase } from './supabase'
import { ApiError } from './errors'
import type { Place } from '../../types'
import { placeRowToPlace } from '../data-mappers'

// ------------------------------------------------------------------
// CRUD functions — Supabase
// ------------------------------------------------------------------

export async function getPlaces(): Promise<Place[]> {
  const { data, error } = await supabase
    .from('places')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new ApiError(500, error.message)
  }

  return (data ?? []).map(placeRowToPlace)
}

export async function createPlace(payload: {
  name: string
  note: string
  lat: number
  lng: number
}): Promise<Place> {
  const { data, error } = await supabase
    .from('places')
    .insert({
      name: payload.name,
      note: payload.note,
      lat: payload.lat,
      lng: payload.lng,
    })
    .select()
    .single()

  if (error) {
    throw new ApiError(500, error.message)
  }

  return placeRowToPlace(data)
}

export async function updatePlace(
  id: string,
  payload: { name?: string; note?: string },
): Promise<Place> {
  const { data, error } = await supabase
    .from('places')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116' || error.message?.includes('No rows')) {
      throw new ApiError(404, 'Place not found')
    }
    throw new ApiError(500, error.message)
  }

  return placeRowToPlace(data)
}

export async function deletePlace(id: string): Promise<void> {
  const { error } = await supabase
    .from('places')
    .delete()
    .eq('id', id)

  if (error) {
    if (error.message?.includes('No rows')) {
      throw new ApiError(404, 'Place not found')
    }
    throw new ApiError(500, error.message)
  }
}

// ------------------------------------------------------------------
// Error helpers
// ------------------------------------------------------------------

export function isNotFoundError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404
}
