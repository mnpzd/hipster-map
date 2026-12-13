# ARCHITECTURE.md

Фактическая архитектура проекта «Хипстерская карта» на момент v2.0.

> Ссылки на код: путь от корня `src/`.

---

## 1. Части приложения

### 1.1 Экраны и модалки

| Часть | Файл | Назначение |
|---|---|---|
| **Login page** | `components/LoginPage.tsx` | Вход / регистрация. Два режима переключаются без перезагрузки. Email — uncontrolled (ref + localStorage). Пароль — controlled (useState), minLength=6. Имя — опционально при регистрации. |
| **Main layout** | `App.tsx` | Шапка (заголовок + счётчик мест + user pill) + карта 2:1 список. Inline-стили для `.mapWrapper`, `.mapPane`, `.sidebar`. |
| **Карта** | `components/MapView.tsx` | Leaflet-карта (`INITIAL_ZOOM = 12`, центр — Москва). Константа `PLACE_ZOOM = 16` для выбора места. Кастомный PNG-маркер + зелёная подсветка выбранного. При клике по карте → форма добавления. При клике по маркеру → выбор места + зум `Math.max(map.getZoom(), 16)`. |
| **Список мест** | `components/PlaceList.tsx` | `PlaceListInner` — сайдбар с рамкой. `PlaceList` — пустое состояние. Для каждого места: название + обрывок заметки (≤90 символов, функция `snippet()`). Выбранная карточка: полная заметка + кнопки «Изменить» / «Удалить». |
| **Модалка места** | `components/PlaceFormModal.tsx` | Форма с полями «Название» (обязательное) и «Заметка» (≤200 символов со счётчиком). Кнопки: «Сохранить», «Удалить» (только при редактировании, с `window.confirm`), «Отмена». Закрытие по Escape. `role="dialog"`, `aria-modal="true"`, `autoFocus` на name input. |

### 1.2 Управление состоянием

| Слой | Файл | Что делает |
|---|---|---|
| **AuthProvider** | `context/AuthContext.tsx` | `loading → authenticated / unauthenticated / conflict`. На маунте валидирует токен из `auth-token` в localStorage. Экспортирует `login`, `register`, `logout`, `refresh`. |
| **usePlaces** | `hooks/usePlaces.ts` | CRUD для мест. При наличии `userId` — запросы к серверу. Без `userId` — чтение/запись в `localStorage` (ключ `hipster-map:v1`). |
| **App state** | `App.tsx` | `selectedId` (выбранное место), `editor` (режим создания/редактирования), `focusNonce` (форсирует повторный зум карты). |

### 1.3 Сетевой слой

| Файл | Роль |
|---|---|
| `lib/api/client.ts` | Централизованный `request<T>(path, options)`. Определяет режим по `VITE_API_URL`. Если пуст — маршрутизирует в mock. |
| `lib/api/mock.ts` | Полная имитация API в памяти: пользователи, токены, места. `GET/POST/PATCH/DELETE` для `/auth/*` и `/places/*`. Пароли хранятся как `btoa()` (base64, **не хэш**). Данные сбрасываются при перезапуске dev-сервера. |
| `lib/api/errors.ts` | Класс `ApiError(status, message)`. |
| `lib/api/places.ts` | CRUD эндпоинты: `getPlaces`, `createPlace`, `updatePlace`, `deletePlace`, `isNotFoundError`. |
| `lib/api/auth.ts` | `login`, `register`, `logout`, `hasToken`. |

---

## 2. Сущности и поля

### 2.1 User

| Поле | Тип | Обязательно | Источник |
|---|---|---|---|
| `id` | `string` (UUID) | Да | Генерируется mock/сервером |
| `email` | `string` | Да | Ввод пользователя, уникальность по email (case-insensitive) |
| `name` | `string?` | Нет | Ввод пользователя при регистрации |
| `createdAt` | `string` (ISO 8601) | Да | Генерируется при создании |

### 2.2 Place

| Поле | Тип | Обязательно | Источник |
|---|---|---|---|
| `id` | `string` (UUID) | Да | Генерируется mock/сервером (или `crypto.randomUUID()` в офлайн) |
| `userId` | `string` | Да | Связь с пользователем, из токена на сервере; пустая строка `''` в офлайн-режиме |
| `name` | `string` | Да | Ввод пользователя, `trim()`, не пусто |
| `note` | `string` | Нет | Ввод пользователя, `trim()`, макс 200 символов |
| `lat` | `number` | Да | WGS-84, клик по карте |
| `lng` | `number` | Да | WGS-84, клик по карте |
| `createdAt` | `string` (ISO 8601) | Да | Генерируется при создании |
| `updatedAt` | `string` (ISO 8601) | Да | Обновляется при каждой правке |

### 2.3 LocalPlaceV1 ( backward compatibility )

```ts
type LocalPlaceV1 = Omit<Place, 'userId'>
```

Используется только для загрузки данных из `localStorage` (ключ `hipster-map:v1`), созданного в v1 без авторизации.

---

## 3. Схемы данных

### Схема 1: Хранение и связи

```
┌──────────────────────────────────────────────────┐
│                  localStorage                     │
│                                                  │
│  auth-token ────────────────────────────────────► │  "uuid-string"
│                                                  │
│  hipster-map:v1  ───────────────────────────────► │  [                    │
│  (offline-only,                               │    { id, name, note,     │
│   userId = '' }                               │      lat, lng,         │
│                                                │      createdAt,        │
│                                                │      updatedAt         │
│                                                │    }                   │
│                                                │  ]                     │
│                                                │   ↑                    │
│                                                │   │ only when          │
│                                                │   │ userId is null     │
└──────────────────────────────────────────────────┘


         Memory (AuthContext + mock server)

  ┌──────────────────┐          ┌──────────────────────────────┐
  │  AuthState       │          │  mock.ts (in-memory)         │
  │                  │          │                              │
  │  ┌────────────┐  │          │  _users: [{                  │
  │  │ loading    │  │          │    id, email,               │
  │  ├────────────┤  │          │    passwordHash,            │
  │  │ authenticated│ │          │    name?, createdAt         │
  │  │  └─ user   │  │          │  }, ...]                    │
  │  │  └─ token  │  │          │                              │
  │  ├────────────┤  │          │  _tokens: {                  │
  │  │ unauthenticated│    │   │    "token-uuid": "user-uuid"  │
  │  ├────────────┤  │          │  }                           │
  │  │ conflict   │  │          │                              │
  │  └────────────┘  │          │  _places: [                   │
  └──────────────────┘          │    {                         │
                                │      id, userId, name,       │
                                │      note, lat, lng,         │
                                │      createdAt, updatedAt    │
                                │    }, ...                    │
                                │  ]                           │
                                └──────────────────────────────┘


         Данные, отправляемые на сервер (когда VITE_API_URL настроен)

  POST /api/auth/register     → User + token
  POST /api/auth/login        → User + token
  GET  /api/auth/me           → validates token
  POST /api/auth/logout       → invalidates token

  GET    /api/places          → Place[]  (filtered by userId from token)
  POST   /api/places          → Place    (userId filled from token)
  PATCH  /api/places/:id      → Place    (userId check: only owner)
  DELETE /api/places/:id      → 204      (userId check: only owner)
```

**Связи:**

```
User 1 ─── N Place

  userId на месте ←──── из Bearer-токена
                     ←──── на сервере автоматически
                     ←──── в офлайне: '' (пустая строка)
```

---

### Схема 2: Сценарий «Добавить место»

```
Пользователь                    Приложение                      Хранение
──────────────                  ──────────────                  ────────

клик по карте
  │                               │
  │──────────────────────────────►│ MapView
  │                               │  MapClickHandler
  │                               │  event.latlng.lat/lng
  │                               │
  │                               │───────────────────────────►│ App.handleMapClick()
  │                               │                             │
  │                               │                             │ setEditor({
  │                               │                             │   mode: 'create',
  │                               │                             │   lat, lng
  │                               │                             │ })
  │                               │
  │◄──────────────────────────────│ PlaceFormModal (открыта)
  │  ввожу:                       │
  │  название: «Кофейня»          │
  │  заметка: «Wi-Fi быстрый»    │
  │                               │
  │  нажимаю «Сохранить»          │
  │                               │
  │──────────────────────────────►│ handleSubmit()
  │                               │  name.trim() !== '' ✓
  │                               │  onSubmit({name, note})
  │                               │
  │                               │───────────────────────────►│ App.handleSubmit()
  │                               │                             │
  │                               │                             │ addPlace(name, note, lat, lng)
  │                               │                             │
  │                               │        ┌──────────────────┐ │
  │                               │        │ userId есть?     │ │
  │                               │        └────┬─────────┬───┘ │
  │                               │      да    │         │  нет │
  │                               │      ┌──────┘         └─────┐│
  │                               │      │                      ││
  │                               │      ▼                      ▼│
  │                               │  apiCreatePlace()    localStorage.setItem()
  │                               │  POST /api/places    hipster-map:v1
  │                               │  { name, note,       │   [ ...old, newPlace ]
  │                               │    lat, lng }        │
  │                               │  ┌────┐              │
  │                               │  │mock│              │
  │                               │  └─┬──┘              │
  │                               │    │                  │
  │                               │    │ generate UUID    │
  │                               │    │ userId from      │
  │                               │    │ _tokens[token]   │
  │                               │    │ createdAt/now    │
  │                               │    │ updatedAt=now    │
  │                               │    ▼                  │
  │                               │  _places.push(place)  │
  │                               │                      │
  │                               │◄─────────────────────┘│
  │                               │  setPlaces([...])    │
  │                               │  setSelectedId(id)   │
  │                               │  setEditor(null)     │
  │                               │
  │◄──────────────────────────────│ Маркер на карте
  │                               │  Строка в списке
  │                               │  Счётчик: N+1
  │                               │


Результат:
  - Place объект в _places (mock) или localStorage
  - Маркер появляется на карте в точке клика
  - Место первым в списке (сортировка по createdAt desc)
  - Счётчик в шапке обновлён
```

---

## 4. Ограничения текущей реализации

### 4.1 Хранение паролей

Mock-сервер хранит пароли как `btoa(password)` — это **base64-кодирование, не хэш**. Это **не предназначено** для защиты данных. Только для демонстрации.

### 4.2 Токены

- Токен — простой `crypto.randomUUID()` строка.
- Нет истечения, нет refresh-token, нет blacklist (кроме `logout` который удаляет из `_tokens`).
- При перезапуске dev-сервера все токены теряются.

### 4.3 localStorage

| Ключ | Данные | Примечание |
|---|---|---|
| `auth-token` | Бearer-токен авторизации | Очищается при `logout` |
| `hipster-map:v1` | Места без `userId` | Только офлайн-режим; содержит устаревший формат |
| `lastLoginEmail` | Последний email | Автозаполнение, не ограничено по размеру |

Очистка данных сайта удаляет все данные. Нет миграций между версиями ключей.

### 4.4 Mock-сервер

- Данные в памяти (`_users`, `_tokens`, `_places`) — **сбрасываются** при каждом перезапуске dev-сервера.
- Нет email-верификации.
- Нет rate-limiting.
- Нет шифрования данных.
- Двойная регистрация по email заблокирована (409).
- Нет ограничения на количество мест.

### 4.5 Авторизация

- Нет восстановленного пароля.
- Нет сессий / нескольких устройств.
- `email` уникален case-insensitively.
- Пароль: минимум 6 символов (клиент + mock-сервер).

### 4.6 Карта

- Стартовый зум фиксирован на 12, центр — Москва.
- Не запоминает последний вид (зум/центр после перезагрузки = Москва 12).
- Тайлы: OpenStreetMap, нужен интернет. Без сети — серая карта, маркеры видны.

---

## 5. CSS-классы и стили

Все стили в одном файле `src/index.css`. Компоненты используют CSS-классы напрямую, без UI-компонентов.

### Layout

| Класс | Назначение |
|---|---|
| `.app` | Корневой flex-контейнер, 100vh |
| `.header` | Шапка: flex, space-between, padding 12px 24px |
| `.header__title` | Заголовок «Крутая карта крутых мест», pill-стиль |
| `.header__right` | Правый край шапки: flex, gap 12px, auto margin |
| `.header__counter` | Счётчик мест, pill-стиль, lime-фон |
| `.header__user-pill` | Пилка пользователя: rose-фон, green имя, red кнопка выхода |
| `.header__user-icon` | Иконка маркера в user pill (20×20) |
| `.header__user-name` | Имя пользователя (color: accent-green) |
| `.header__user-logout` | Кнопка выхода (color: signal-red) |
| `.layout` | CSS Grid: `2fr 1fr`, gap 16px, padding 0 24px |
| `.map-pane` | Контейнер карты, flex 1, overflow hidden |
| `.sidebar` | Контейнер списка, accent-lime фон |
| `.window__header` | Заголовок окна (карта/список): primary фон, белый текст |

### Place cards

| Класс | Назначение |
|---|---|
| `.place` | Карточка места: border, border-radius 20px, surface фон |
| `.place--selected` | Выбранная карточка: accent-rose фон |
| `.place__button` | Кнопка-обёртка карточки |
| `.place__name` | Название места (16px, 700) |
| `.place__snippet` | Обрывок заметки (≤90 символов, muted color) |
| `.place__note` | Полная заметка выбранной карточки |
| `.place__actions` | Кнопки «Изменить»/«Удалить» для выбранной карточки |

### Modal / Fields

| Класс | Назначение |
|---|---|
| `.modal-backdrop` | Подложка модалки, z-index 2000, rgba overlay |
| `.modal` | Окно модалки: 480px, border 3px, radius 20px |
| `.modal__title` | Заголовок модалки |
| `.modal__actions` | Ряд кнопок внизу модалки |
| `.field` | Группа label+input |
| `.field__label` | Подпись поля |
| `.field__input` | Поле ввода / textarea |
| `.field__input--textarea` | textarea модификатор |
| `.field__hint` | Подсказка / счётчик символов |
| `.field__hint--warning` | Оранжевый warning (≥180 символов) |
| `.field__hint--danger` | Красный danger (=200 символов, bold) |
| `.form-error` | Сообщение об ошибке (signal-red) |

### Buttons

| Класс | Назначение |
|---|---|
| `.button` | Базовая кнопка: pill-стиль, border 2px |
| `.button--primary` | Primary: primary фон, белый текст |
| `.button--danger` | Опасное действие: signal-red текст |
| `.button-link` | Кнопка-ссылка: underline, no border |

### Login

| Класс | Назначение |
|---|---|
| `.login-page` | Полноэкранная страница входа |
| `.login-card` | Карточка формы: 400px, border 3px |
| `.login-title` | Заголовок «Вход» / «Регистрация» |
| `.login-error` | Ошибка авторизации |
| `.login-switch` | Переключение Вход↔Регистрация |

### Map markers

| Класс | Назначение |
|---|---|
| `.marker--selected` | Выбранный маркер: divIcon, зелёный круг ::before |

### Empty state

| Класс | Назначение |
|---|---|
| `.empty` | Пустое состояние: muted color, centered |

### Dead CSS-классы (не используются в JSX)

| Класс | Причина |
|---|---|
| `.header__user` | Старый класс, заменён на `.header__user-pill` |
| `.header__user-group` | Не реализовано |
| `.header__logout` | Старый класс, заменён на `.header__user-logout` |
| `.window` | Layout через inline-стили |

---

## 6. Предложения на будущее

| # | Что | Зачем | Где в PRD |
|---|---|---|---|
| 1 | Заменить `btoa()` на `bcrypt`/`argon2` | Безопасность паролей | §5 «Не входит» |
| 2 | Реализовать refresh-token | Долгоживущие сессии | §5 «Не входит» |
| 3 | Добавить восстановление пароля | UX | §5 «Не входит» |
| 4 | Запоминать последний зум/центр карты | UX | §5 «Не входит» |
| 5 | Миграция localStorage ключей (v1 → v2) | Совместимость версий | — |
| 6 | Поддержать нескольких пользователей в офлайн-режиме | Данные без сервера | §5 «Не входит» |
| 7 | Добавить `VITE_API_URL` с реальным бэкендом | production-ready | — |
