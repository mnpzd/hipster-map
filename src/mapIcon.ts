import L from 'leaflet'
import markerIcon from './assets/marker-icon.png'
import markerIcon2x from './assets/marker-icon-2x.png'

const iconOptions = {
  iconSize: [48, 48] as [number, number],
  iconAnchor: [24, 48] as [number, number],
  popupAnchor: [0, -48] as [number, number],
}

// Default marker: custom PNG image.
export const placeIcon = new L.Icon({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: undefined,
  ...iconOptions,
})

// Selected marker: custom PNG with a green circle behind it via divIcon.
export const selectedPlaceIcon: L.DivIcon = L.divIcon({
  className: 'marker--selected',
  iconSize: [64, 64] as L.PointExpression,
  iconAnchor: [32, 64] as L.PointExpression,
  popupAnchor: [0, -64] as L.PointExpression,
  html: `<img src="${markerIcon}" style="width:48px;height:48px;display:block;" />`,
})
