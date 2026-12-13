import { request } from './client'
import { ApiError } from './errors'
import type { Place } from '../../types'

// ------------------------------------------------------------------
// CRUD functions
// ------------------------------------------------------------------

export async function getPlaces(): Promise<Place[]> {
  return request<Place[]>('/places')
}

export async function createPlace(payload: {
  name: string
  note: string
  lat: number
  lng: number
}): Promise<Place> {
  return request<Place>('/places', {
    method: 'POST',
    json: payload,
  })
}

export async function updatePlace(
  id: string,
  payload: { name?: string; note?: string },
): Promise<Place> {
  return request<Place>(`/places/${id}`, {
    method: 'PATCH',
    json: payload,
  })
}

export async function deletePlace(id: string): Promise<void> {
  return request<void>(`/places/${id}`, {
    method: 'DELETE',
  })
}

// ------------------------------------------------------------------
// Error helpers
// ------------------------------------------------------------------

export function isNotFoundError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404
}
