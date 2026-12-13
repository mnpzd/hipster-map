# Hipster Map — контекст для новой сессии

## Что работает сейчас

- **Стек:** React 19 + Vite 7 + TypeScript, Leaflet 1.9 + react-leaflet 5, тайлы OpenStreetMap (без ключа).
- **Авторизация (mock):** Email + пароль через mock-сервер (`src/lib/api/mock.ts`). Состояния: `loading`, `authenticated`, `unauthenticated`, `conflict`. Mock валидирует email+пароль, генерирует уникальный токен. Демо: `demo@hipster-map.local` / `demo123456`.
- **Пароли:** хранятся как `btoa()` (base64, **не хэш**). Только для демонстрации.
- **Авторизация (fix):** Поле email — uncontrolled (ref + localStorage) для обхода React 19 бага с `disabled={isProcessing}`. `disabled` убран со всех инпутов, блокировка только на кнопках.
- **Пароль:** минимум 6 символов (клиент + mock-сервер), hint "Минимум 6 символов". Поле имени — опционально при регистрации.
- **Сессия (persist):** Токены, пользователи и места persist в `localStorage` (ключи `mock:tokens:v1`, `mock:users:v1`, `mock:places:v1`). Демо-пользователь (`demo@hipster-map.local`) создаётся только если хранилище пусто (`_users.length === 0`). При перезагрузке страницы `refresh()` находит токен в `localStorage`, валидирует через `GET /auth/me`.
- **Данные:** localStorage, ключ `hipster-map:v1`. Массив `{ id, name, note, lat, lng, userId, createdAt, updatedAt }`. `userId = ''` в офлайн-режиме.
- **Компоновка:** Вариант A — карта 2/3 слева, список 1/3 справа, шапка на всю ширину. Только десктоп. CSS Grid `grid-template-columns: 2fr 1fr`.
- **UX:** Клик по карте → модалка «Новое место» (название + заметка до 200 символов). Клик по маркеру или строке списка → подсветка места, приближение зум 16 (MIN: `Math.max(map.getZoom(), 16)`). Кнопки «Изменить» / «Удалить» в выбранной строке. Модалка редактирования с кнопкой «Удалить» (в одном ряду с Сохранить/Отмена). Закрытие по Escape, защита от двойного клика.
- **Маркеры:** кастомный PNG (`src/assets/marker-icon.png`, 48×48 px). Выбранный маркер — тот же PNG + зелёный круг (`#a8d84f`, 64 px) через `L.DivIcon` + `::before`. Точка привязки — центр нижней грани (`iconAnchor: [24, 48]`).
- **Карта:** CSS-фильтр `sepia(0.2) hue-rotate(290deg) saturate(0.8) brightness(1.05)` на `.leaflet-tile-pane` — розовый оттенок тайлов. Фильтр не затрагивает маркеры и UI. Стартовый центр — Москва `[55.7558, 37.6173]`, зум 12. Константы: `INITIAL_ZOOM = 12`, `PLACE_ZOOM = 16`.
- **Дизайн-система:** CSS-переменные в `:root` (9 цветов, скругления, отступы). Компоненты реализованы через CSS-классы (не shadcn/ui компоненты). Шрифт Nunito.
- **Шапка:** `h1` с текстом «Крутая карта крутых мест» (пилюля, фон `accent-rose`, обводка 2px `primary-deep`, текст `on-surface`), справа контейнер `.header__right` с счётчиком «Отмечено мест: N» (пилюля, lime-фон) и user pill после авторизации. User pill: фон `accent-rose`, обводка 2px `primary-deep`, внутри иконка маркера (20×20), имя пользователя (цвет `accent-green`), кнопка «Выйти» (цвет `signal-red`). Правый край pill выровнен с правым краем карты.
- **Окна:** Карта в `.map-pane`, список в `.sidebar`. Оба с рамкой `primary-deep`, скруглением 20px. Заголовки окон: `.window__header` (фон `primary`, белый текст, padding 12px 16px, скругление `lg`) над картой и списком — тексты «Карта» и «Отмеченные места».
- **Модалка:** `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-title"`. `autoFocus` на name input, `noValidate` на form. Счётчик символов:橙色 при ≥ 180, красный при = 200 (danger). Кнопки: «Сохранить» (primary), «Удалить» (danger, только при редактировании, с `window.confirm`), «Отмена».

## Ограничения среды

- Node/pnpm **нет в PATH**. Node путь: `C:\Users\user\AppData\Local\Programs\GIGACODE\resources\nodejs\node.exe` (v22.16.0).
- pnpm store: `--store-dir .pnpm-store` внутри проекта.
- `.npmrc`: `node-linker=hoisted` (иначе Vite не стартует).
- Dev-сервер: порт **5173** (58828 занят).
- Фоновая задача: запускать с `&`, не блокировать терминал.
- Внешние UI-библиотеки не устанавливаем (нет npm в PATH). Только CSS.
- Тесты не пишем.
- `React.StrictMode` **отключён** в `main.tsx` (double-mount ломает email persistence).

## Файловая структура

```
src/
  App.tsx               — layout, модалка, header с user pill
  index.css             — все стили (токены + layout + components)
  mapIcon.ts            — L.Icon (обычный) + L.DivIcon (выбранный)
  types.ts              — Place (с userId), User (с name?), AuthState
  hooks/usePlaces.ts    — CRUD + localStorage fallback (userId === null → local)
  components/
    MapView.tsx         — карта, Marker, MapClickHandler, FocusOnSelect, PLACE_ZOOM/INITIAL_ZOOM
    PlaceList.tsx       — PlaceList + PlaceListInner (обёртка сайдбара)
    PlaceFormModal.tsx  — модалка: Escape-закрытие, удаление с confirm(), счётчик символов
    LoginPage.tsx       — страница входа/регистрации (uncontrolled email + controlled password)
  assets/marker-icon.png      — кастомный маркер (PNG, 48×48), marker-icon-2x.png (72×72)
```

## Аудит — незадокументированные особенности

### localStorage ключи

| Ключ | Где используется | Назначение |
|---|---|---|
| `hipster-map:v1` | `usePlaces.ts` — места в client-only режиме | Данные мест без сервера |
| `auth-token` | `auth.ts`, `AuthContext.tsx` — Bearer-токен авторизации | Сессия |
| `lastLoginEmail` | `LoginPage.tsx` — восстановление email | Автозаполнение при повторном входе |
| `mock:tokens:v1` | `mock.ts` — map token→userId | Persist токенов |
| `mock:users:v1` | `mock.ts` — пользователи | Persist пользователей |
| `mock:places:v1` | `mock.ts` — места | Persist мест |

### API эндпоинты — mock маршруты

Все 8 маршрутов (register, login, auth/me, logout, places CRUD) в `mock.ts`. Путь: `path.replace(/^\/api/, '')` — оба `/api/...` и `...` работают.

### Неиспользуемые файлы

| Файл | Причина |
|---|---|
| `src/assets/marker.png` | Старый маркер, не импортируется |
| `src/assets/marker-icon-selected.png` | Не используется (selected — L.DivIcon) |
| `src/assets/marker-icon-selected-2x.png` | Не используется |

### Dead CSS-классы (определены в CSS, но не используются в JSX)

| Класс | Где в CSS | Причина |
|---|---|---|
| `.header__user` | index.css | Старый класс, заменён на `header__user-pill` |
| `.header__user-group` | index.css | Не используется, не было реализовано |
| `.header__logout` | index.css | Старый класс, заменён на `header__user-logout` |
| `.window` | index.css | Определён, но не используется — layout через inline-стили |

### Реализованные vs задокументированные детали

| Деталь | Реализация | Где задокументировано |
|---|---|---|
| Заголовки окон `.window__header` | ✓ реализовано | DESIGN.md (как `window-header`), PRD |
| Удалённая FAB-кнопка (geocoding v1.2-v1.4) | ✓ удалена полностью | PRD (v1.4 section), AGENTS.md |
| UI-компоненты `src/components/ui/` | ✗ не созданы | AGENTS.md (structure) — CSS-классы используются вместо |
| Жёсткие тени `box-shadow: 4px 4px 0` | ✗ не добавлены (DESIGN.md запрещает) | AGENTS.md (SEARCH-PROMPT.md plan) — отменено |

### Поведения, подтверждённые как задокументированные

- `React.StrictMode` отключён в `main.tsx`.
- Password validation: `minLength={6}` + hint "Минимум 6 символов".
- Modal: `autoFocus` на name input, `noValidate` на form.
- Error display: `role="alert"` на login error и form-error.
- Mode switch: clears name+password, keeps email (uncontrolled через ref).
- Button text during auth: "Подключаюсь...".
- Auth form: `autoComplete="email"` / `autoComplete="current-password"` (login) / `autoComplete="new-password"` (register).
- Error messages: «Пользователь с таким email уже существует» (409), «Неверный пароль» (401), «Пользователь не найден. Зарегистрируйтесь» (404).
- Mock-сервер: `delay(200ms)` на каждый запрос для имитации сетевой задержки.
- Mock-places фильтруются по `userId` из токена: `_placesForUser(userId)`.
- `usePlaces`: при `userId === null` — читает/пишет в localStorage (`hipster-map:v1`). При `userId` — запросы к серверу, при 404 → пустой массив.
- PlaceList: `snippet()` — обрывок заметки до 90 символов с `…` для невыбранных карточек.

### Что НЕ менять

- Компоновку (карта 2/3, список 1/3).
- Данные (localStorage ключ, schema, userId field).
- Функции (добавление, редактирование, удаление, выбор места, приближение).
- Маркеры (уже кастомные PNG с зелёным кругом).
- CSS-фильтр карты (уже розовый оттенок).
- Тесты — не писать.
- Временные файлы PLAN-v1.1 — v1.4.
- UI-компоненты из `src/components/ui/` — не создаются (CSS-классы используются вместо).
