/**
 * Tests for PlaceList — empty state, selection, edit/delete buttons.
 *
 * Catches:
 * - Empty state message not showing when 0 places
 * - Selected card not getting correct class
 * - Edit/delete buttons not rendering for selected place
 * - Non-selected cards not showing edit/delete buttons
 * - Full note shown for selected, snippet for non-selected
 *
 * Required packages: vitest, @testing-library/react
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PlaceList } from './PlaceList'
import type { Place } from '../types'

function makePlace(overrides: Partial<Place> = {}): Place {
  return {
    id: 'p-1',
    userId: 'user-1',
    name: 'Кофе',
    note: 'Взять фильтр',
    lat: 55.7558,
    lng: 37.6173,
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
    ...overrides,
  }
}

const ON_SELECT = vi.fn()
const ON_EDIT = vi.fn()
const ON_DELETE = vi.fn()

function renderList(places: Place[] = [], selectedId: string | null = null) {
  return render(
    <PlaceList
      places={places}
      selectedId={selectedId}
      onSelect={ON_SELECT}
      onEdit={ON_EDIT}
      onDelete={ON_DELETE}
    />,
  )
}

describe('PlaceList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ---- Empty state ----

  describe('empty state', () => {
    it('shows empty message when no places', () => {
      renderList([])
      expect(screen.getByText('Пока ничего не отмечено — кликните на карту.')).toBeInTheDocument()
    })

    it('does not render a list when empty', () => {
      const { container } = renderList([])
      expect(container.querySelector('ul')).not.toBeInTheDocument()
    })
  })

  // ---- Selected state ----

  describe('selection', () => {
    it('applies place--selected class to selected card', () => {
      const place = makePlace({ id: 'p-1' })
      renderList([place], 'p-1')
      const selectedCard = screen.getByRole('button', { name: /Кофе/i }).closest('li')
      expect(selectedCard).toHaveClass('place--selected')
    })

    it('does NOT apply place--selected to non-selected cards', () => {
      const place1 = makePlace({ id: 'p-1', name: 'Первое' })
      const place2 = makePlace({ id: 'p-2', name: 'Второе' })
      renderList([place1, place2], 'p-1')

      const buttons = screen.getAllByRole('button', { name: /Первое|Второе/i })
      const secondCard = buttons.find((btn) => btn.textContent?.includes('Второе'))?.closest('li')
      expect(secondCard?.classList.contains('place--selected')).toBe(false)
    })

    it('shows edit and delete buttons for selected place', () => {
      const place = makePlace({ id: 'p-1' })
      renderList([place], 'p-1')
      expect(screen.getByText('Изменить')).toBeInTheDocument()
      expect(screen.getByText('Удалить')).toBeInTheDocument()
    })

    it('does NOT show edit/delete for non-selected places', () => {
      const place = makePlace({ id: 'p-1' })
      renderList([place], null)
      expect(screen.queryByText('Изменить')).not.toBeInTheDocument()
      expect(screen.queryByText('Удалить')).not.toBeInTheDocument()
    })
  })

  // ---- Callbacks ----

  describe('callbacks', () => {
    it('calls onSelect when card button is clicked', () => {
      const place = makePlace({ id: 'p-1' })
      renderList([place], null)
      fireEvent.click(screen.getByRole('button', { name: /Кофе/i }))
      expect(ON_SELECT).toHaveBeenCalledWith(place)
    })

    it('calls onEdit with place when Изменить clicked', () => {
      const place = makePlace({ id: 'p-1' })
      renderList([place], 'p-1')
      fireEvent.click(screen.getByText('Изменить'))
      expect(ON_EDIT).toHaveBeenCalledWith(place)
    })

    it('calls onDelete with id when Удалить clicked', () => {
      const place = makePlace({ id: 'p-1' })
      renderList([place], 'p-1')
      fireEvent.click(screen.getByText('Удалить'))
      expect(ON_DELETE).toHaveBeenCalledWith('p-1')
    })
  })

  // ---- Note display ----

  describe('note display', () => {
    it('shows full note for selected place', () => {
      const note = 'This is a very long note that should be shown in full for the selected place because the user needs to read it carefully'
      const place = makePlace({ id: 'p-1', note })
      renderList([place], 'p-1')
      expect(screen.getByText(note)).toBeInTheDocument()
    })

    it('shows truncated note for non-selected place', () => {
      const note = 'a'.repeat(200)
      const place = makePlace({ id: 'p-1', note })
      renderList([place], null)
      // Should show snippet (90 chars + ellipsis), not full note
      expect(screen.queryByText(note)).not.toBeInTheDocument()
      const snippetText = note.slice(0, 90).trimEnd() + '…'
      expect(screen.getByText(snippetText)).toBeInTheDocument()
    })

    it('does NOT show note element when note is empty', () => {
      const place = makePlace({ id: 'p-1', note: '' })
      const { container } = renderList([place], 'p-1')
      const noteSpans = container.querySelectorAll('.place__note, .place__snippet')
      expect(noteSpans).toHaveLength(0)
    })

    it('shows note when selected place has empty note (no snippet rendered)', () => {
      const place = makePlace({ id: 'p-1', note: '' })
      renderList([place], 'p-1')
      // No snippet shown, but place__note also not shown because note is empty
      // (both are gated by `place.note &&`)
      expect(screen.queryByText('…')).not.toBeInTheDocument()
    })
  })

  // ---- Multiple places ----

  describe('multiple places', () => {
    it('renders all places in the list', () => {
      const places = [
        makePlace({ id: 'p-1', name: 'Первое' }),
        makePlace({ id: 'p-2', name: 'Второе' }),
        makePlace({ id: 'p-3', name: 'Третье' }),
      ]
      renderList(places)
      expect(screen.getByText('Первое')).toBeInTheDocument()
      expect(screen.getByText('Второе')).toBeInTheDocument()
      expect(screen.getByText('Третье')).toBeInTheDocument()
    })

    it('renders a ul with class place-list', () => {
      renderList([makePlace()])
      const ul = document.querySelector('.place-list')
      expect(ul).toBeInTheDocument()
    })
  })
})
