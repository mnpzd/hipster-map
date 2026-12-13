# План удаления v1.4

Дата: 16.11.2026
Статус: выполнено

## Удаление FAB-кнопки и геолокации

**Причина:** функция ввода адреса через FAB-кнопку не работала корректно — геолокация Nominatim ставила метки на неправильные координаты, несмотря на исправления (удаление `, Russia`, добавление `User-Agent`).

**Решение:** полностью удалить geocoding-функционал и FAB-кнопку.

### Удалённое

- `MapView.tsx`: убран `onAddPlace` проп, FAB-кнопка, обёртка в `<>`.
- `App.tsx`: убран тип `createByAddress`, стейты `geocodedPoint`/`geocodeError`/`isGeocoding`, функция `handleGeocode`, функция `handleAddPlaceAtCenter`, все address-пропы из `PlaceFormModal`.
- `PlaceFormModal.tsx`: убраны пропы `showAddressField`, `address`, `onAddressChange`, `onGeocode`, `geocodedPoint`, `geocodeError`, `isGeocoding`, а также блок рендеринга поля адреса и результатов геолокации.
- `index.css`: убраны стили `.field__row`, `.modal__geocode-result`, `.fab`, `.modal__delete`.

### Оставшееся

- Клик по карте → модальная форма «Новое место» (как было изначально).
- Модальная форма редактирования с кнопкой «Удалить» в строке кнопок.
- Закрытие по Escape, цветной счётчик символов заметки.
