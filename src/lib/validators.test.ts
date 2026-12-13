/**
 * Tests for isValidPlace runtime validator.
 *
 * Catches: corrupted localStorage entries, missing required fields,
 * type mismatches, null/undefined values.
 *
 * Required packages: vitest
 */
import { describe, expect, it } from 'vitest'
import { isValidPlace } from './validators'

describe('isValidPlace', () => {
  const validPlace = {
    id: 'place-123',
    name: 'Кофе',
    note: 'Взять фильтр',
    lat: 55.7558,
    lng: 37.6173,
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
  }

  // ---- Valid inputs ----

  it('returns true for a fully valid Place object', () => {
    expect(isValidPlace(validPlace)).toBe(true)
  })

  it('returns true for a Place with empty strings', () => {
    const minimal = {
      id: '',
      name: '',
      note: '',
      lat: 0,
      lng: 0,
      createdAt: '',
      updatedAt: '',
    }
    expect(isValidPlace(minimal)).toBe(true)
  })

  // ---- Invalid: null / primitive ----

  it('returns false for null', () => {
    expect(isValidPlace(null)).toBe(false)
  })

  it('returns false for undefined', () => {
    expect(isValidPlace(undefined)).toBe(false)
  })

  it('returns false for a string', () => {
    expect(isValidPlace('not a place')).toBe(false)
  })

  it('returns false for a number', () => {
    expect(isValidPlace(42)).toBe(false)
  })

  it('returns false for an array', () => {
    expect(isValidPlace([1, 2, 3])).toBe(false)
  })

  it('returns false for a boolean', () => {
    expect(isValidPlace(true)).toBe(false)
  })

  // ---- Invalid: wrong types for required fields ----

  it('returns false when id is not a string', () => {
    expect(isValidPlace({ ...validPlace, id: 123 })).toBe(false)
  })

  it('returns false when name is not a string', () => {
    expect(isValidPlace({ ...validPlace, name: null })).toBe(false)
  })

  it('returns false when note is not a string', () => {
    expect(isValidPlace({ ...validPlace, note: undefined })).toBe(false)
  })

  it('returns false when lat is not a number', () => {
    expect(isValidPlace({ ...validPlace, lat: '55' })).toBe(false)
  })

  it('returns false when lng is not a number', () => {
    expect(isValidPlace({ ...validPlace, lng: null })).toBe(false)
  })

  it('returns false when createdAt is not a string', () => {
    expect(isValidPlace({ ...validPlace, createdAt: 123 })).toBe(false)
  })

  it('returns false when updatedAt is not a string', () => {
    expect(isValidPlace({ ...validPlace, updatedAt: undefined })).toBe(false)
  })

  // ---- Invalid: missing fields ----

  it('returns false when missing the id field', () => {
    const { id: _, ...rest } = validPlace
    expect(isValidPlace(rest as never)).toBe(false)
  })

  it('returns false when missing the name field', () => {
    const { name: _, ...rest } = validPlace
    expect(isValidPlace(rest as never)).toBe(false)
  })

  it('returns false when missing the note field', () => {
    const { note: _, ...rest } = validPlace
    expect(isValidPlace(rest as never)).toBe(false)
  })

  it('returns false when missing the lat field', () => {
    const { lat: _, ...rest } = validPlace
    expect(isValidPlace(rest as never)).toBe(false)
  })

  it('returns false when missing the lng field', () => {
    const { lng: _, ...rest } = validPlace
    expect(isValidPlace(rest as never)).toBe(false)
  })

  it('returns false when missing createdAt or updatedAt', () => {
    const { createdAt: _, updatedAt: __, ...rest } = validPlace
    expect(isValidPlace(rest as never)).toBe(false)
  })
})
