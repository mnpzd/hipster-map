/**
 * Tests for placeRowToPlace data mapper.
 *
 * Catches: column-name mismatches, missing fields, wrong types,
 * broken migration from Supabase to internal shape.
 *
 * Required packages: vitest
 */
import { describe, expect, it } from 'vitest'
import { placeRowToPlace } from './data-mappers'

describe('placeRowToPlace', () => {
  const row = {
    id: 'place-123',
    user_id: 'user-456',
    name: 'Кофе',
    note: 'Взять фильтр',
    lat: 55.7558,
    lng: 37.6173,
    created_at: '2026-01-15T10:00:00.000Z',
    updated_at: '2026-01-15T10:00:00.000Z',
  }

  it('maps all fields correctly', () => {
    const result = placeRowToPlace(row)
    expect(result).toEqual({
      id: 'place-123',
      userId: 'user-456',
      name: 'Кофе',
      note: 'Взять фильтр',
      lat: 55.7558,
      lng: 37.6173,
      createdAt: '2026-01-15T10:00:00.000Z',
      updatedAt: '2026-01-15T10:00:00.000Z',
    })
  })

  it('handles empty string name and note', () => {
    const emptyRow = { ...row, name: '', note: '' }
    const result = placeRowToPlace(emptyRow)
    expect(result.name).toBe('')
    expect(result.note).toBe('')
  })

  it('handles zero coordinates', () => {
    const zeroCoords = { ...row, lat: 0, lng: 0 }
    const result = placeRowToPlace(zeroCoords)
    expect(result.lat).toBe(0)
    expect(result.lng).toBe(0)
  })

  it('handles different date formats', () => {
    const dateRow = {
      ...row,
      created_at: '2026-12-01T00:00:00+03:00',
      updated_at: '2026-12-01T12:30:00Z',
    }
    const result = placeRowToPlace(dateRow)
    expect(result.createdAt).toBe('2026-12-01T00:00:00+03:00')
    expect(result.updatedAt).toBe('2026-12-01T12:30:00Z')
  })

  it('does not mutate the input row', () => {
    const original = { ...row }
    placeRowToPlace(row)
    expect(row).toEqual(original)
  })
})
