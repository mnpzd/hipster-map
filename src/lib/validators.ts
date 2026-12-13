import type { Place } from '../types.ts'

/**
 * Runtime check that a deserialized value conforms to Place shape.
 *
 * Used when loading from localStorage to guard against corrupted entries.
 */
export function isValidPlace(value: unknown): value is Place {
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
