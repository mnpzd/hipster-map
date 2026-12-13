import { useEffect, useRef } from 'react'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import type { LeafletMouseEvent } from 'leaflet'
import type { Place } from '../types'
import { placeIcon, selectedPlaceIcon } from '../mapIcon'

const INITIAL_ZOOM = 12
const PLACE_ZOOM = 16

type MapViewProps = {
  places: Place[]
  selectedPlace: Place | null
  focusNonce: number
  modalOpen: boolean
  onMapClick: (point: { lat: number; lng: number }) => void
  onSelect: (id: string) => void
}

function MapClickHandler({
  onMapClick,
  modalOpen,
}: {
  onMapClick: (point: { lat: number; lng: number }) => void
  modalOpen: boolean
}) {
  const map = useMap()
  const callbackRef = useRef(onMapClick)

  useEffect(() => {
    callbackRef.current = onMapClick
  })

  useEffect(() => {
    if (modalOpen) return

    const handleClick = (event: LeafletMouseEvent) => {
      callbackRef.current({ lat: event.latlng.lat, lng: event.latlng.lng })
    }
    map.on('click', handleClick)
    return () => {
      map.off('click', handleClick)
    }
  }, [map, modalOpen])

  return null
}

function FocusOnSelect({
  place,
  nonce,
}: {
  place: Place | null
  nonce: number
}) {
  const map = useMap()

  useEffect(() => {
    if (!place || nonce === 0) return
    map.setView(
      [place.lat, place.lng],
      Math.max(map.getZoom(), PLACE_ZOOM),
      { animate: false },
    )
  }, [nonce])

  return null
}

export function MapView({
  places,
  selectedPlace,
  focusNonce,
  modalOpen,
  onMapClick,
  onSelect,
}: MapViewProps) {
  return (
    <MapContainer center={[55.7558, 37.6173]} zoom={INITIAL_ZOOM} className="map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {places.map((place) => {
        const selected = place.id === selectedPlace?.id
        return (
          <Marker
            key={place.id}
            position={[place.lat, place.lng]}
            icon={selected ? selectedPlaceIcon : placeIcon}
            zIndexOffset={selected ? 1000 : 0}
            eventHandlers={{
              click: () => {
                onSelect(place.id)
              },
            }}
          />
        )
      })}
      <MapClickHandler onMapClick={onMapClick} modalOpen={modalOpen} />
      <FocusOnSelect place={selectedPlace} nonce={focusNonce} />
    </MapContainer>
  )
}
