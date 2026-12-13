import { useMemo, useState, useCallback } from 'react'
import { MapView } from './components/MapView'
import { PlaceListInner } from './components/PlaceList'
import { PlaceFormModal } from './components/PlaceFormModal'
import type { PlaceFormValues } from './components/PlaceFormModal'
import { usePlaces } from './hooks/usePlaces'
import { useAuth } from './context/AuthContext'
import type { Place } from './types'
import markerIcon from './assets/marker-icon.png'
import { pluralize } from './lib/pluralize'
import { sortByCreatedDesc } from './lib/place-utils'

type EditorState =
  | { mode: 'create'; lat: number; lng: number }
  | { mode: 'edit'; place: Place }

export default function App() {
  const authCtx = useAuth()
  const userId = authCtx.status === 'authenticated' ? authCtx.user.id : null

  const { places, isLoading, error: placesError, addPlace, updatePlace, removePlace } = usePlaces(userId)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusNonce, setFocusNonce] = useState(0)
  const [editor, setEditor] = useState<EditorState | null>(null)

  const sortedPlaces = useMemo(
    () => sortByCreatedDesc(places),
    [places],
  )

  const selectedPlace = places.find((place) => place.id === selectedId) ?? null

  const handleMapClick = useCallback(
    (point: { lat: number; lng: number }) => {
      setEditor({ mode: 'create', lat: point.lat, lng: point.lng })
    },
    [],
  )

  function handleSelect(place: Place) {
    setSelectedId(place.id)
    setFocusNonce((nonce) => nonce + 1)
  }

  function handleMarkerSelect(id: string) {
    setSelectedId(id)
    setFocusNonce((nonce) => nonce + 1)
  }

  async function handleSubmit(values: PlaceFormValues) {
    if (!editor) return

    if (editor.mode === 'create') {
      const place = await addPlace(values.name, values.note, editor.lat, editor.lng)
      setSelectedId(place.id)
    } else {
      await updatePlace(editor.place.id, values.name, values.note)
    }

    setEditor(null)
  }

  function handleDelete(id: string) {
    removePlace(id)
    if (selectedId === id) setSelectedId(null)
  }

  const inlineStyles = {
    mapWrapper: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      background: '#fff7fb',
      border: '3px solid #2A1B4A',
      borderRadius: '20px',
      boxShadow: 'none',
      gridArea: 'map',
    } as React.CSSProperties,
    mapPane: {
      flex: 1,
      minHeight: 0,
      overflow: 'hidden',
      borderRadius: '0 0 20px 20px',
      background: '#fff7fb',
    } as React.CSSProperties,
    sidebar: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      background: '#c6e86b',
      border: '3px solid #2A1B4A',
      borderRadius: '20px',
      boxShadow: 'none',
      overflow: 'hidden',
      gridArea: 'sidebar',
    } as React.CSSProperties,
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="header__title">Крутая карта крутых мест</h1>
        <div className="header__right">
          <span className="header__counter">
            Отмечено {pluralize(places.length, ['место', 'места', 'мест'])}
          </span>
          {authCtx.status === 'authenticated' && (
            <div className="header__user-pill">
              <img className="header__user-icon" src={markerIcon} alt="" />
              <span className="header__user-name">
                {authCtx.user.name || authCtx.user.email}
              </span>
              <button
                className="header__user-logout"
                onClick={authCtx.logout}
              >
                Выйти
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="layout">
        <div style={inlineStyles.mapWrapper}>
          <h2 className="window__header">Карта</h2>
          <div style={inlineStyles.mapPane}>
            <MapView
              places={places}
              selectedPlace={selectedPlace}
              focusNonce={focusNonce}
              modalOpen={editor !== null}
              onMapClick={handleMapClick}
              onSelect={handleMarkerSelect}
            />
          </div>
        </div>

        <div style={inlineStyles.sidebar}>
          <h2 className="window__header">Отмеченные места</h2>
          {isLoading ? (
            <p className="empty">Загрузка...</p>
          ) : placesError ? (
            <p className="empty" style={{ color: 'var(--signal-red)' }}>
              {placesError}
            </p>
          ) : (
            <PlaceListInner
              places={sortedPlaces}
              selectedId={selectedId}
              onSelect={handleSelect}
              onEdit={(place) => {
                setEditor({ mode: 'edit', place })
              }}
              onDelete={handleDelete}
            />
          )}
        </div>
      </main>

      {editor && (
        <PlaceFormModal
          title={
            editor.mode === 'create' ? 'Новое место' : 'Редактирование места'
          }
          initialName={editor.mode === 'create' ? '' : editor.place.name}
          initialNote={editor.mode === 'create' ? '' : editor.place.note}
          onSubmit={handleSubmit}
          onCancel={() => {
            setEditor(null)
          }}
          onDelete={
            editor.mode === 'edit'
              ? () => {
                  removePlace(editor.place.id)
                  if (selectedId === editor.place.id) setSelectedId(null)
                  setEditor(null)
                }
              : undefined
          }
        />
      )}
    </div>
  )
}
