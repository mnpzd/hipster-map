# План доработки v1.2

Дата: 16.11.2026
Статус: выполнено

## 1. Удаление в одну строку с «Сохранить»/«Отмена»

**Проблема:** кнопка «Удалить место» в модалке редактирования находилась отдельно, под формой, с рамкой-разделителем.

**Решение:**
- Переместить кнопку «Удалить» внутрь `modal__actions` — тот же ряд, что «Сохранить» и «Отмена».
- Кнопка «Удалить» появляется только в режиме `edit` (когда есть `onDelete` проп).
- Сохранить `window.confirm()` для подтверждения.
- Сократить текст кнопки с «Удалить место» до «Удалить» (в той же строке длина имеет значение).
- CSS-класс `.modal__delete` больше не нужен для разметки (остается в CSS, но не используется).

## 2. Адрес при добавлении через FAB-кнопку

**Проблема:** FAB-кнопка «+» сразу открывала форму добавления на центре карты без возможности ввести адрес.

**Решение:**

### Новое состояние редактора
```
{ mode: 'createByAddress'; address: string; lat: number; lng: number }
```

### Компоненты
- `PlaceFormModal` расширяет пропы:
  - `showAddressField?: boolean` — рендерит поле «Адрес»
  - `address?: string` — значение поля ввода
  - `onAddressChange?: (address: string) => void` — onChange
  - `onGeocode?: (address: string) => void` — вызвать API
  - `geocodedPoint?: { lat, lng } | null` — результат поиска
  - `geocodeError?: string | null` — ошибка поиска
- В модалке при `showAddressField`:
  - Поле ввода адреса + кнопка «Найти»
  - Кнопка «Найти» disabled, пока поле не заполнено
  - При поиске — Nominatim API, результат показывается под формой
- CSS `.field__row` — flex-ряд: input + button

### Логика в App.tsx
- `handleAddPlaceAtCenter` → устанавливает `createByAddress` состояние
- `handleGeocode` — вызывает Nominatim OpenStreetMap API:
  ```
  GET https://nominatim.openstreetmap.org/search?format=json&q={address},Russia&limit=1
  ```
  - Успех → обновляет `geocodedPoint` и `editor.lat/lng`
  - Не найдено → `geocodeError`
  - Ошибка сети → `geocodeError`
- `handleSubmit` обрабатывает `createByAddress` так же, как `create`
- При переключении режима (клик по карте, отмена) — очистка address/geo состояния

### Nominatim
- Бесплатный, без API-ключа (как и тайлы OSM)
- Header `Accept-Language: ru` для русских результатов
- `addressdetails=1` для полного адреса
- Rate-limited: использовать с осторожностью, в MVP — приёмлемо
