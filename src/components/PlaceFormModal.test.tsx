/**
 * Tests for PlaceFormModal — form validation and character counter.
 *
 * Catches:
 * - Empty name submitted without error
 * - Character counter not showing warning/danger classes
 * - Submit error not displayed
 * - Submitted values not matching form state
 *
 * Required packages: vitest, @testing-library/react
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { PlaceFormModal } from './PlaceFormModal'
import type { PlaceFormValues } from './PlaceFormModal'

// Suppress React 19 strict-mode double-mount logs in tests
vi.spyOn(console, 'error').mockImplementation(() => {})

function createMockCallbacks() {
  const onSubmit = vi.fn<(values: PlaceFormValues) => Promise<void>>()
  const onCancel = vi.fn()
  return { onSubmit, onCancel }
}

describe('PlaceFormModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  // ---- Submit validation ----

  describe('submit validation', () => {
    it('does NOT call onSubmit when name is empty', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName=""
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const saveButton = screen.getByRole('button', { name: /Сохранить/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(onSubmit).not.toHaveBeenCalled()
      })
    })

    it('shows error message when name is empty', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName=""
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const saveButton = screen.getByRole('button', { name: /Сохранить/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(
          'Введите название места.',
        )
      })
    })

    it('resets error when user starts typing a name', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName=""
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      // Trigger error first
      fireEvent.click(screen.getByRole('button', { name: /Сохранить/i }))
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument()
      })

      // Now type a name
      const input = screen.getByLabelText(/Название/i)
      fireEvent.change(input, { target: { value: 'Кофе' } })

      // Error should be gone
      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    it('calls onSubmit with trimmed values when name is non-empty', async () => {
      const { onSubmit } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Кофе"
          initialNote="Взять фильтр"
          onSubmit={onSubmit}
          onCancel={() => {}}
        />,
      )

      const saveButton = screen.getByRole('button', { name: /Сохранить/i })
      fireEvent.click(saveButton)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({
          name: 'Кофе',
          note: 'Взять фильтр',
        })
      })
    })

    it('handles onSubmit error and shows error message', async () => {
      const { onCancel } = createMockCallbacks()
      const onSubmit = vi.fn<() => Promise<void>>().mockRejectedValue(
        new Error('Не удалось добавить место'),
      )
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Кофе"
          initialNote="Фильтр"
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      fireEvent.click(screen.getByRole('button', { name: /Сохранить/i }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(
          'Не удалось добавить место',
        )
      })
      // Modal stays open (onCancel NOT called)
      expect(onCancel).not.toHaveBeenCalled()
    })

    it('uses fallback error message when thrown value is not an Error', async () => {
      const onSubmit = vi.fn<() => Promise<void>>().mockRejectedValue('some string error')
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Кофе"
          initialNote=""
          onSubmit={onSubmit}
          onCancel={() => {}}
        />,
      )

      fireEvent.click(screen.getByRole('button', { name: /Сохранить/i }))

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(
          'Не удалось сохранить место',
        )
      })
    })
  })

  // ---- Character counter ----

  describe('character counter', () => {
    it('shows 0/200 when note is empty', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Тест"
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const counter = screen.getByText('0/200')
      expect(counter).toBeInTheDocument()
      expect(counter.className).toBe('field__hint')
    })

    it('applies warning class when note is 180+ characters', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      const note190 = 'a'.repeat(190)
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Тест"
          initialNote={note190}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const counter = screen.getByText('190/200')
      expect(counter.className).toContain('field__hint--warning')
    })

    it('applies warning class at exactly 180 characters', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      const note180 = 'a'.repeat(180)
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Тест"
          initialNote={note180}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const counter = screen.getByText('180/200')
      expect(counter.className).toContain('field__hint--warning')
    })

    it('does NOT show warning at 179 characters', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      const note179 = 'a'.repeat(179)
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Тест"
          initialNote={note179}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const counter = screen.getByText('179/200')
      expect(counter.className).toBe('field__hint')
    })

    it('applies danger class at exactly 200 characters', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      const note200 = 'a'.repeat(200)
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Тест"
          initialNote={note200}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const counter = screen.getByText('200/200')
      expect(counter.className).toContain('field__hint--danger')
    })

    it('shows dynamic counter as user types in note', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName="Тест"
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const textarea = screen.getByLabelText(/Заметка/i)
      fireEvent.change(textarea, { target: { value: 'Hello' } })

      await waitFor(() => {
        expect(screen.getByText('5/200')).toBeInTheDocument()
      })
    })
  })

  // ---- Modal behavior ----

  describe('modal structure', () => {
    it('renders with correct role and aria attributes', async () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName=""
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title')
      expect(screen.getByText('Новое место')).toHaveAttribute('id', 'modal-title')
    })

    it('has autoFocus on the name input', () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName=""
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const input = screen.getByLabelText(/Название/i)
      expect(input).toHaveFocus()
    })

    it('has noValidate on the form', () => {
      const { onSubmit, onCancel } = createMockCallbacks()
      render(
        <PlaceFormModal
          title="Новое место"
          initialName=""
          initialNote=""
          onSubmit={onSubmit}
          onCancel={onCancel}
        />,
      )

      const form = screen.getByRole('form')
      expect(form).toHaveAttribute('noValidate')
    })
  })
})
