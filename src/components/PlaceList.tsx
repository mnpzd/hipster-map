import type { Place } from '../types'

const SNIPPET_LENGTH = 90

function snippet(note: string): string {
  const text = note.trim()
  if (text.length <= SNIPPET_LENGTH) return text
  return `${text.slice(0, SNIPPET_LENGTH).trimEnd()}…`
}

type PlaceListProps = {
  places: Place[]
  selectedId: string | null
  onSelect: (place: Place) => void
  onEdit: (place: Place) => void
  onDelete: (id: string) => void
}

export function PlaceList({
  places,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
}: PlaceListProps) {
  return places.length === 0 ? (
    <p className="empty">Пока ничего не отмечено — кликните на карту.</p>
  ) : (
    <ul className="place-list">
      {places.map((place) => {
        const selected = place.id === selectedId
        return (
          <li
            key={place.id}
            className={selected ? 'place place--selected' : 'place'}
          >
            <button
              type="button"
              className="place__button"
              onClick={() => {
                onSelect(place)
              }}
            >
              <span className="place__name">{place.name}</span>
              {selected
                ? place.note && (
                    <span className="place__note">{place.note}</span>
                  )
                : place.note && (
                    <span className="place__snippet">
                      {snippet(place.note)}
                    </span>
                  )}
            </button>
            {selected && (
              <div className="place__actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onEdit(place)
                  }}
                >
                  Изменить
                </button>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onDelete(place.id)
                  }}
                >
                  Удалить
                </button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function PlaceListInner({
  places,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
}: PlaceListProps) {
  return (
    <div
      className="sidebar"
      style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}
    >
      {places.length === 0 ? (
        <p className="empty">Пока ничего не отмечено — кликните на карту.</p>
      ) : (
        <ul className="place-list" style={{ flex: 1, overflowY: 'auto' }}>
          {places.map((place) => {
            const selected = place.id === selectedId
            return (
              <li
                key={place.id}
                className={selected ? 'place place--selected' : 'place'}
              >
                <button
                  type="button"
                  className="place__button"
                  onClick={() => {
                    onSelect(place)
                  }}
                >
                  <span className="place__name">{place.name}</span>
                  {selected
                    ? place.note && (
                        <span className="place__note">{place.note}</span>
                      )
                    : place.note && (
                        <span className="place__snippet">
                          {snippet(place.note)}
                        </span>
                      )}
                </button>
                {selected && (
                  <div className="place__actions">
                    <button
                      type="button"
                      className="button"
                      onClick={() => {
                        onEdit(place)
                      }}
                    >
                      Изменить
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={() => {
                        onDelete(place.id)
                      }}
                    >
                      Удалить
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
