# План миграции на серверную архитектуру

Дата: 23.11.2026
Статус: фронтенд-часть завершена

## Контекст

Проект «Хипстерская карта» ранее работал только с `localStorage` — без сервера, без пользователей, без синхронизации. Задача — подготовить фронтенд к подключению бэкенда, базы данных и настоящего входа, **сохранив текущие данные, оформление и сценарии**.

## Что сделано

### 1. Типы (`src/types.ts`)

- Добавлен тип `User`: `{ id, email, createdAt }`
- В `Place` добавлено поле `userId: string`
- Добавлен тип `AuthState` — discriminated union для состояния аутентификации
- Добавлен тип `LocalPlaceV1` — для миграции старых данных без userId

### 2. API-клиент (`src/lib/api/client.ts`)

Единый `request<T>(path, options)` — обёртка над `fetch`:
- Автоподстановка `Content-Type: application/json`
- Автоподстановка токена из `localStorage` (`Authorization: Bearer <token>`)
- Бросает `ApiError(status, detail)` при ошибках
- Базовый URL — `VITE_API_URL` (из `.env`) или `http://127.0.0.1:3000/api`

### 3. API слоёв

**`src/lib/api/places.ts`** — CRUD для мест:
- `getPlaces()` → `GET /api/places`
- `createPlace(data)` → `POST /api/places`
- `updatePlace(id, data)` → `PATCH /api/places/:id`
- `deletePlace(id)` → `DELETE /api/places/:id`

**`src/lib/api/auth.ts`** — аутентификация:
- `login(email, password)` → `POST /api/auth/login`
- `register(email, password, name?)` → `POST /api/auth/register`
- `logout()` — удаляет токен
- `hasToken()` — проверяет наличие токена

### 4. AuthContext (`src/context/AuthContext.tsx`)

React Context с состоянием аутентификации:
- При монтировании проверяет токен через `GET /api/auth/me`
- Методы `login`, `register`, `logout`, `refresh`
- Авто-логин: при потере токена — сброс в `unauthenticated`

### 5. usePlaces (`src/hooks/usePlaces.ts`)

Переписан с поддержкой двух режимов:

**Режим сервера (userId не пуст):**
- При монтировании загружает места с сервера
- Операции (`addPlace`, `updatePlace`, `removePlace`) — через API
- localStorage не используется

**Режим без сервера (userId пуст):**
- Работает как раньше — `localStorage`
- Данные не синхронизируются

**Миграция:** при первом входе новые аккаунты начинаются с пустой карты. Существующие данные из `localStorage` (ключ `hipster-map:v1`) доступны если пользователь работает без входа.

### 6. LoginPage (`src/components/LoginPage.tsx`)

Страница входа/регистрации:
- Переключение режимов «Вход» / «Регистрация»
- Поля: email, пароль, имя (только регистрация)
- Валидация, отображение ошибок, disabled во время загрузки
- Стили: `.login-page`, `.login-card`, `.login-title`, `.login-error`, `.login-switch`

### 7. main.tsx

- Обёртка `<App />` в `<AuthProvider>`
- Conditional rendering: если `unauthenticated` → `<LoginPage />`, иначе → `<App />`

### 8. App.tsx

- Получает `userId` из `AuthContext`
- Передаёт `userId` в `usePlaces`
- Показывает «Загрузка...» если данные ещё не подгружены
- Показывает ошибку если загрузка не удалась
- Состояние `loading` от AuthProvider → `null` (не рендерит)

### 9. Стили (`src/index.css`)

Добавлены стили для LoginPage:
- `.login-page` — центрирование на экране
- `.login-card` — рамка, скругление, фон как у модального окна
- `.login-title`, `.login-error`, `.login-switch`
- `.button-link` — для переключения login/register

## Что НЕ менялось

- Компоновка карты 2:1
- Цвета, шрифты, DESIGN.md стили
- Логика карты (Leaflet, тайлы, маркеры)
- Модальная форма (название + заметка)
- Поведение списка (новые сверху, подсветка выбранного)
- Счётчик символов заметки
- Все UI-тексты на русском

## Что осталось сделать (бэкенд)

### Сервер (отдельный проект `server/`)

```
server/
  routes/
    places.ts    # CRUD endpoints
    auth.ts      # login, register, /me, logout
  middleware/
    auth.ts      # JWT verification
  db/
    schema.sql   # PostgreSQL schema
  index.ts       # entry point (Express/Fastify)
```

### Схема БД (PostgreSQL)

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX places_user_id_idx ON places(user_id);
```

### Что нужно в бэкенде

1. `POST /api/auth/register` — создать пользователя, вернуть `{ user, token }`
2. `POST /api/auth/login` — проверить пароль, вернуть `{ user, token }`
3. `GET /api/auth/me` — валидировать токен, вернуть пользователя
4. `GET /api/places` — вернуть места текущего пользователя
5. `POST /api/places` — создать место (userId из токена)
6. `PATCH /api/places/:id` — обновить место текущего пользователя
7. `DELETE /api/places/:id` — удалить место текущего пользователя

## Переменные окружения

| Переменная | Описание | По умолчанию |
|---|---|---|
| `VITE_API_URL` | URL бэкенд-сервера | `http://127.0.0.1:3000/api` |

Скопируйте `.env.example` в `.env` и укажите URL вашего сервера.

## Как проверить

1. Без сервера: `VITE_API_URL` пустой → `usePlaces(null)` (unauthenticated) → LoginPage → после входа → `usePlaces(userId)` → API calls. Если API недоступен, покажет ошибку.
2. С сервером: укажите `VITE_API_URL`, запустите сервер → полная работа с БД.

## Структура после миграции

```
src/
  components/
    MapView.tsx           # ← без изменений
    PlaceFormModal.tsx    # ← без изменений
    PlaceList.tsx         # ← без изменений
    LoginPage.tsx         # ← НОВОЕ
  context/
    AuthContext.tsx       # ← НОВОЕ
  hooks/
    usePlaces.ts          # ← ПЕРЕПИСАН (API + localStorage)
  lib/
    api/
      client.ts           # ← НОВОЕ (fetch wrapper)
      places.ts           # ← НОВОЕ (REST для мест)
      auth.ts             # ← НОВОЕ (REST для входа)
  types.ts                # ← РАСШИРЕН (User, AuthState)
  main.tsx                # ← ОБНОВЛЁН (AuthProvider)
  App.tsx                 # ← ОБНОВЛЁН (auth guard)
```
