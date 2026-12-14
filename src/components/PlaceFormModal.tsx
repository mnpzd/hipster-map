import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

const NOTE_MAX_LENGTH = 200

export type PlaceFormValues = {
  name: string
  note: string
}

type PlaceFormModalProps = {
  title: string
  initialName: string
  initialNote: string
  onSubmit: (values: PlaceFormValues) => void
  onCancel: () => void
  onDelete?: () => void
}

export function PlaceFormModal({
  title,
  initialName,
  initialNote,
  onSubmit,
  onCancel,
  onDelete,
}: PlaceFormModalProps) {
  const [name, setName] = useState(initialName)
  const [note, setNote] = useState(initialNote)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleKeydown)
    return () => {
      document.removeEventListener('keydown', handleKeydown)
    }
  }, [onCancel])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setSubmitError('Введите название места.')
      return
    }

    try {
      await onSubmit({ name, note })
    } catch (err) {
      // Save failed — keep modal open, show error, keep entered data
      setSubmitError(err instanceof Error ? err.message : 'Не удалось сохранить место')
    }
  }

  return (
    <div className="modal-backdrop">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <h2 id="modal-title" className="modal__title">
          {title}
        </h2>
        <form onSubmit={handleSubmit} noValidate role="form">
          <div className="field">
            <label className="field__label" htmlFor="place-name">
              Название
            </label>
            <input
              id="place-name"
              className="field__input"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setSubmitError(null)
              }}
              autoFocus
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="place-note">
              Заметка
            </label>
            <textarea
              id="place-note"
              className="field__input field__input--textarea"
              value={note}
              rows={4}
              maxLength={NOTE_MAX_LENGTH}
              onChange={(event) => {
                setNote(event.target.value)
              }}
            />
            <span
              className={
                note.length >= NOTE_MAX_LENGTH
                  ? 'field__hint field__hint--danger'
                  : note.length >= NOTE_MAX_LENGTH - 20
                    ? 'field__hint field__hint--warning'
                    : 'field__hint'
              }
            >
              {note.length}/{NOTE_MAX_LENGTH}
            </span>
          </div>
          {submitError && (
            <p className="form-error" role="alert">
              {submitError}
            </p>
          )}
          <div className="modal__actions">
            <button type="submit" className="button button--primary">
              Сохранить
            </button>
            {onDelete && (
              <button
                type="button"
                className="button button--danger"
                onClick={() => {
                  if (window.confirm('Удалить это место?')) {
                    onDelete()
                  }
                }}
              >
                Удалить
              </button>
            )}
            <button type="button" className="button" onClick={onCancel}>
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
