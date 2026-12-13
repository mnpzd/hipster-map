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
| **AuthProvider** | `context/AuthContext.tsx` | `idle → authenticated / unauthenticated / conflict`. На маунте восстанавливает сессию из Supabase localStorage. Слушает `onAuthStateChange` для F5-persistence. Экспортирует `login`, `register`, `logout`, `refresh`. |
| **usePlaces** | `hooks/usePlaces.ts` | CRUD для мест через Supabase `places` таблица. Авто-миграция v1 localStorage → Supabase при первом входе. `user_id` привязывается при INSERT. RLS таблицы обеспечивает изоляцию по пользователю. |
| **App state** | `App.tsx` | `selectedId` (выбранное место), `editor` (режим создания/редактирования), `focusNonce` (форсирует повторный зум карты). |

### 1.3 Сетевой слой

| Файл | Роль |
|---|---|
| `lib/api/supabase.ts` | Инициализация Supabase клиента через `createClient()`. Экспортирует `supabase` инстанс, `PlacesRow` тип, `supabaseUserToUser()` маппер. |
| `lib/api/errors.ts` | Класс `ApiError(status, message)`. |
| `lib/api/places.ts` | CRUD эндпоинты: `getPlaces`, `createPlace`, `updatePlace`, `deletePlace`, `isNotFoundError`. |
| `lib/api/auth.ts` | `login`, `register`, `logout`. Использует Supabase Auth SDK (`signInWithPassword`, `signUp`, `signOut`). |

---

## 2. Сущности и поля

### 2.1 User

| Поле | Тип | Обязательно | Источник |
|---|---|---|---|
| `id` | `string` (UUID) | Да | Supabase Auth (автоматически) |
| `email` | `string` | Да | Supabase Auth, уникальность enforced на уровне Auth |
| `name` | `string?` | Нет | `user_metadata.name` из Supabase Auth (задаётся при регистрации) |
| `createdAt` | `string` (ISO 8601) | Да | `user.created_at` из Supabase Auth |

### 2.2 Place

| Поле | Тип | Обязательно | Источник |
|---|---|---|---|
| `id` | `string` (UUID) | Да | Supabase (автоматически, генерируется на сервере) |
| `user_id` | `string` | Да | Привязывается при INSERT, RLS фильтрует по текущему пользователю |
| `name` | `string` | Да | Ввод пользователя, `trim()`, не пусто |
| `note` | `string` | Нет | Ввод пользователя, `trim()`, макс 200 символов |
| `lat` | `number` | Да | WGS-84, клик по карте |
| `lng` | `number` | Да | WGS-84, клик по карте |
| `created_at` | `string` (ISO 8601) | Да | Supabase (автоматически) |
| `updated_at` | `string` (ISO 8601) | Да | Обновляется при каждой правке (клиент отправляет timestamp) |

### 2.3 Migrated Place (localStorage v1)

Старый формат мест из `localStorage` (ключ `hipster-map:v1`). Используется только для **миграции** — при первом входе данные конвертируются в Supabase и localStorage очищается.

---

## 3. Схемы данных

### 3.1 Supabase Infrastructure

```
┌─────────────────────────────────────────────────────────────────┐
│                        Supabase Cloud                            │
│                                                                  │
│  ┌──────────────────────┐    ┌─────────────────────────────────┐│
│  │  Auth (GoTrue)       │    │  PostgreSQL Database            ││
│  │                      │    │                                 ││
│  │  Users table         │    │  ┌──────────────────────────┐   ││
│  │  (id, email,         │    │  │  places                  │   ││
│  │   user_metadata,     │    │  │  ┌────────────────────┐  │   ││
│  │   created_at)        │    │  │  │ id          uuid   │  │   ││
│  │                      │    │  │  │ user_id     uuid   │  │   ││
│  │  Sessions            │    │  │  │ name        text   │  │   ││
│  │  (access_token,      │    │  │  │ note        text   │  │   ││
│  │   refresh_token,     │    │  │  │ lat         float  │  │   ││
│  │   expires_at)        │    │  │  │ lng         float  │  │   ││
│  │                      │    │  │  │ created_at  timest │  │   ││
│  │  RLS enabled         │    │  │  │ updated_at  timest │  │   ││
│  └──────────────────────┘    │  │  └────────────────────┘  │   ││
│                              │  └──────────────────────────┘   ││
│                              │                                 ││
│                              │  RLS Policies:                  ││
│                              │  SELECT/INSERT/UPDATE/DELETE    ││
│                              │  USING (auth.uid() = user_id)   ││
│                              └─────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘

Клиент (browser) → createClient(SUPABASE_URL, PUBLISHABLE_KEY)
  → Auth: signInWithPassword / signUp / signOut / onAuthStateChange
  → DB: supabase.from('places').select/insert/update/delete
```

**Авторизация:**

| Операция | Метод | Поведение |
|---|---|---|
| Вход | `supabase.auth.signInWithPassword({ email, password })` | Возвращает `session { user, access_token }`. Сессия хранится в localStorage (`sb-hipster-map-auth-token`). |
| Регистрация | `supabase.auth.signUp({ email, password, options: { data: { name } } })` | Создаёт пользователя + сессию. Имя сохраняется в `user_metadata`. |
| Выход | `supabase.auth.signOut()` | Очищает сессию из localStorage. |
| Восстановление | `supabase.auth.getSession()` + `onAuthStateChange` | На маунте проверяет сохранённую сессию. `onAuthStateChange` слушает ренюшен токена. |

**Таблица `places` (RLS):**

| Операция | Метод | Фильтрация |
|---|---|---|
| Чтение | `.select('*').order('created_at', { ascending: false })` | RLS: `auth.uid() = user_id` |
| Создание | `.insert({ user_id, name, note, lat, lng })` | RLS: пользователь видит только свои записи |
| Обновление | `.update({ name, note, updated_at }).eq('id', id)` | RLS: только владелец |
| Удаление | `.delete().eq('id', id)` | RLS: только владелец |

### 3.2 Связи и хранение

```
User 1 ─── N Place

  user_id на месте ←──── из AuthContext (userId)
                     ←──── enforced RLS на уровне БД
                     ←──── клиент отправляет user_id при INSERT
```

### 3.3 Сценарий «Добавить место»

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
  │                               │  supabase.from('places')     ││
  │                               │    .insert({                ││
  │                               │      user_id, name,         ││
  │                               │      note, lat, lng         ││
  │                               │    })                        ││
  │                               │    .select().single()       ││
  │                               │  ┌──────────────────────┐   ││
  │                               │  │ Supabase RLS         │   ││
  │                               │  │ • user_id enforced   │   ││
  │                               │  │ • UUID auto-gen      │   ││
  │                               │  │ • created_at auto    │   ││
  │                               │  └─────────┬────────────┘   ││
  │                               │            │                ││
  │                               │            ▼                ││
  │                               │  Place { id, ... }         ││
  │                               │                              ││
  │                               │◄─────────────────────────────┘│
  │                               │  setPlaces([...])            │
  │                               │  setEditor(null)             │
  │                               │
  │◄──────────────────────────────│ Маркер на карте
  │                               │  Строка в списке
  │                               │  Счётчик: N+1


Результат:
  - Place создан в Supabase с user_id текущего пользователя
  - Маркер появляется на карте в точке клика
  - Место первым в списке (сортировка по created_at desc)
  - Счётчик в шапке обновлён
```

### 3.4 Миграция данных (localStorage v1 → Supabase)

```
Первый вход пользователя → usePlaces(userId) запускает migrateLocalPlaces()
                              │
                              ▼
  1. loadLocalPlaces() читает hipster-map:v1 из localStorage
  2. Если есть места → supabase.from('places').insert([...])
     (user_id привязывается к текущему пользователю)
  3. При успехе → localStorage.removeItem(STORAGE_KEY)
```

---

## 4. Ограничения текущей реализации

### 4.1 Хранение паролей

Пароли хранятся в Supabase Auth (хэшируются bcrypt на стороне Supabase). Это безопасно.

### 4.2 Токены

- Управляются Supabase Auth (`sb-hipster-map-auth-token` в localStorage).
- `autoRefreshToken: true` — Supabase сам ренюшит токен.
- `persistSession: true` — сессия сохраняется при перезагрузке страницы.
- `onAuthStateChange` — слушает изменения сессии (ренюшен, sign-out).

### 4.3 localStorage

| Ключ | Данные | Примечание |
|---|---|---|
| `sb-hipster-map-auth-token` | Сессия Supabase Auth | Управляется автоматически Supabase SDK |
| `hipster-map:v1` | Старые места ( migrate → Supabase ) | Очищается после успешной миграции. После миграции больше не используется. |
| `lastLoginEmail` | Последний email | Автозаполнение на login page |

Очистка данных сайта удаляет все данные. Нет миграций между версиями ключей.

### 4.4 Mock-сервер

**Удалён.** Проект полностью переходит на Supabase. Файлы `mock.ts` и `client.ts` удалены.

### 4.5 Авторизация

- Управление сессиями через Supabase Auth SDK (`autoRefreshToken`, `persistSession`, `onAuthStateChange`).
- Нет восстановленного пароля.
- Нет email-верификации (отключено по умолчанию).
- `email` уникален на уровне Supabase Auth.
- Пароль: минимум 6 символов (клиентская валидация).
- Имя пользователя хранится в `user_metadata.name`.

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
