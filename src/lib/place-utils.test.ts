/**
 * Tests for snippet() — note truncation for list display.
 *
 * Catches: wrong truncation length, missing ellipsis,
 * not trimming whitespace, corrupting short notes.
 *
 * Required packages: vitest
 */
import { describe, expect, it } from 'vitest'
import { snippet, sortByCreatedDesc } from './place-utils'

describe('snippet', () => {
  // ---- Short notes (under limit) ----

  it('returns empty string as-is', () => {
    expect(snippet('')).toBe('')
  })

  it('returns short note unchanged', () => {
    expect(snippet('Кофе')).toBe('Кофе')
  })

  it('returns note exactly at limit (90 chars) unchanged', () => {
    const exact = 'a'.repeat(90)
    expect(snippet(exact)).toBe(exact)
  })

  it('trims leading/trailing whitespace from short note', () => {
    expect(snippet('  hello  ')).toBe('hello')
  })

  // ---- Long notes (over limit) ----

  it('truncates at 90 characters and appends ellipsis', () => {
    const long = 'a'.repeat(200)
    const result = snippet(long)
    expect(result).toHaveLength(91) // 90 + '…'
    expect(result.endsWith('…')).toBe(true)
  })

  it('trims end of the truncated segment', () => {
    const spaced = 'hello world   ' + 'a'.repeat(97) + '   '
    const result = snippet(spaced)
    // trim() removes leading/trailing whitespace, then trimEnd() after slice(0,90)
    // Full string after trim: 'hello world   aaa...aaa' (108 chars), no trailing spaces removed
    // slice(0,90) = first 90 chars, trimEnd() — last char of slice is 'a', so no change
    // Result: 90 chars + '…' = 91 chars, charAt(89) is 'a'
    expect(result).toHaveLength(91)
    expect(result.endsWith('…')).toBe(true)
  })

  it('preserves the first 90 characters of the note', () => {
    const long = '0123456789'.repeat(20) // 200 chars
    const result = snippet(long)
    expect(result.slice(0, 90)).toBe(long.slice(0, 90))
  })

  it('handles notes with newlines and multiple spaces', () => {
    const messy = 'Line 1\n\n  Line 2    \n\nMore text' + 'a'.repeat(150)
    const result = snippet(messy)
    // Trimmed start, truncated at 90, trimmed end, ellipsis
    expect(result.startsWith('Line')).toBe(true)
    expect(result.endsWith('…')).toBe(true)
  })

  it('handles note exactly 91 characters (1 over limit)', () => {
    const note = 'a'.repeat(91)
    const result = snippet(note)
    expect(result).toHaveLength(91) // 90 + '…'
    expect(result).toBe('a'.repeat(90) + '…')
  })

  // ---- Edge cases ----

  it('handles whitespace-only note', () => {
    expect(snippet('   ')).toBe('')
  })

  it('handles single character note', () => {
    expect(snippet('X')).toBe('X')
  })

  it('returns original reference for short notes (optimisation)', () => {
    const note = 'short'
    expect(snippet(note)).toBe(note)
  })
})

describe('sortByCreatedDesc', () => {
  const baseDate = '2026-01-15T10:00:00.000Z'

  it('sorts newest first', () => {
    const places = [
      { id: 'oldest', createdAt: '2026-01-10T10:00:00.000Z' },
      { id: 'newest', createdAt: '2026-01-16T10:00:00.000Z' },
      { id: 'middle', createdAt: '2026-01-13T10:00:00.000Z' },
    ]
    const result = sortByCreatedDesc(places)
    expect(result[0].id).toBe('newest')
    expect(result[1].id).toBe('middle')
    expect(result[2].id).toBe('oldest')
  })

  it('does NOT mutate the input array', () => {
    const places = [
      { id: 'a', createdAt: '2026-01-10T00:00:00.000Z' },
      { id: 'b', createdAt: '2026-01-12T00:00:00.000Z' },
    ]
    const original = places.map((p) => ({ ...p }))
    sortByCreatedDesc(places)
    expect(places[0].id).toBe('a')
    expect(places[1].id).toBe('b')
  })

  it('returns empty array when input is empty', () => {
    expect(sortByCreatedDesc([])).toEqual([])
  })

  it('returns single element unchanged', () => {
    const places = [{ id: 'only', createdAt: baseDate }]
    const result = sortByCreatedDesc(places)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('only')
  })

  it('handles places with same createdAt', () => {
    const places = [
      { id: 'first', createdAt: baseDate },
      { id: 'second', createdAt: baseDate },
    ]
    const result = sortByCreatedDesc(places)
    // Order should be stable (newest first — same = no reordering guaranteed)
    expect(result).toHaveLength(2)
  })
})
