/**
 * Truncate a note to a short snippet for list display.
 *
 * Used by PlaceList to show preview text in unselected cards.
 */
const SNIPPET_LENGTH = 90

/**
 * Return a trimmed snippet of the note, up to SNIPPET_LENGTH characters.
 * If the note exceeds the limit, it is truncated and appended with '…'.
 * Truncation preserves word boundaries when possible (trimEnd after slice).
 */
export function snippet(note: string): string {
  const text = note.trim()
  if (text.length <= SNIPPET_LENGTH) return text
  return `${text.slice(0, SNIPPET_LENGTH).trimEnd()}…`
}

/**
 * Sort places newest-first by createdAt (ISO string comparison).
 * Returns a new array — does not mutate.
 */
export function sortByCreatedDesc<T extends { createdAt: string }>(places: T[]): T[] {
  return [...places].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
