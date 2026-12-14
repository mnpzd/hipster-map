# Hipster Map

A single-page map application for saving and managing places. Built with **React + Vite + Supabase + RLS**, tested with **Vitest** and **Playwright**.

🔗 Live: https://mnpzd.github.io/hipster-map/
🐙 Source: https://github.com/mnpzd/hipster-map

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [pnpm](https://pnpm.io/) package manager

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start dev server
pnpm dev
# Opens at http://127.0.0.1:5173/

# 3. Type-check + build
pnpm build
# Runs tsc --noEmit + vite build

# 4. Preview production build
pnpm preview
```

## Testing

```bash
# Unit / integration tests (Vitest)
pnpm test

# E2E smoke tests (Playwright)
npx playwright test
```

> **Before running Playwright:** set `SMOKE_TEST_URL`, `SMOKE_TEST_EMAIL`, and `SMOKE_TEST_PASSWORD` (via `.env`, environment variables, or CI secrets). In CI these are passed from GitHub Secrets; locally — through `.env` or the shell environment.

> **Test login:** you can register a new account on the login page for manual checks. Test credentials are not stored in the repository.

## Environment Variables

Copy `.env.example` to `.env` and fill in real values:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL. Leave empty for mock (localStorage) mode. |
| `VITE_SUPABASE_PROJECT_URL` | Supabase project URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key. |
| `SMOKE_TEST_URL` | URL used by Playwright smoke tests (default: `http://127.0.0.1:5173`). |
| `SMOKE_TEST_EMAIL` | Test account email for E2E tests. |
| `SMOKE_TEST_PASSWORD` | Test account password for E2E tests. |

> **Important:** Never commit `.env` with real credentials to git. `.env.example` contains only placeholders.

## Backend (Supabase + PostgreSQL)

| Mode | VITE_API_URL | Behavior |
|---|---|---|
| **Mock (default)** | Empty or unset | All data stored in browser localStorage. Demo user: `demo@hipster-map.local` / `demo123456` |
| **Supabase (real)** | `http://.../api` | Fetch requests to a PostgreSQL-backed API with Row Level Security (RLS) policies isolating data by `user_id` |

## Build

```bash
pnpm build
```

Output goes to `dist/`.

## Structure

```
src/
  types.ts            — Place, User, AuthState types
  main.tsx            — Entry point with AuthProvider
  App.tsx             — Main layout (map + sidebar + modal)
  index.css           — CSS tokens, layout, components
  components/         — MapView, PlaceList, PlaceFormModal, LoginPage
  context/            — AuthContext
  hooks/              — usePlaces (CRUD hook)
  lib/api/            — API client + mock server + Supabase client
  assets/             — Map marker PNGs
```

## Key Features

- Interactive Leaflet map with custom styled tiles (sepia/hue filter)
- Markers: custom PNG icon, green highlight for selected place
- Sidebar place list with note preview
- Add / edit / delete places via modal
- Authentication (login / register) with token-based auth; user name shown in header pill
- Row Level Security (RLS) isolates places by user
- Works offline with mock server (localStorage persistence)

---

## CI/CD

Push в ветку `main` запускает воркфлоу `.github/workflows/deploy.yml`, который последовательно выполняет:

1. **`build`** — `tsc --noEmit` (строгой типизации) + `vitest run src` (unit/integration) + `vite build` (production-сборка)
2. **`deploy`** — публикация `dist/` на [GitHub Pages](https://mnpzd.github.io/hipster-map/)
3. **`smoke`** — Playwright-тесты по публичному URL (переменные из GitHub Secrets)

---

## Limitations

- **Восстановление пароля:** не реализовано (SMTP не настраивался).
- **Вход через Google:** не реализован по требованиям PRD v1.
- **Мобильная адаптация:** не требуется (desktop-only).
- **Категории мест:** не реализованы (PRD §9 запрещает без согласования).

---

## Что изменилось после ИДЗ1

| Что | Было | Стало |
|---|---|---|
| **Бэкенд** | Только mock-сервер + localStorage | Supabase PostgreSQL с RLS-политиками |
| **Тесты** | Нет | Unit/integration (Vitest) + E2E smoke (Playwright) |
| **Типизация** | Частичная | Строгая TypeScript-типизация через `tsc --noEmit` в CI-сборке |
| **Зависимости** | react, leaflet, vite | + @supabase/supabase-js, vitest, @playwright/test, @testing-library/* |
| **Скрипты** | `dev`, `build`, `preview` | + `test` (Vitest), Playwright через `npx` |
| **Безопасность** | Не рассматривалась | Аудит безопасности (SECURITY_AUDIT.md), RLS, план по CSP / rate limiting |

---

## Краткий итог аудита безопасности

Подробный отчёт аудита безопасности: [SECURITY_AUDIT.md](./SECURITY_AUDIT.md)

> Полная версия отчёта содержит рекомендации по исправлению, таблицы по каждому finding'у и порядок приоритизации.

| Приоритет | Найдено | Ключевые проблемы |
|---|---|---|
| **Высокий** | 1 | Supabase key в клиентском бандле (риск компенсирован RLS-политиками) |
| **Средний** | 5 | Сессия в localStorage, нет CSP, слабый пароль, нет rate limiting, note-валидация (частично исправлено CHECK-ограничением в БД) |
| **Низкий** | 4 | Email в localStorage, leak error details, Google Fonts, лишние пакеты SDK |

**Рекомендованный порядок исправлений:**

1. Проверить RLS-политики Supabase
2. Добавить CSP meta-тег
3. Усилить политику паролей до 12 символов
4. Добавить rate limiting на клиенте
5. Добавить CHECK-ограничение на note в БД (уже реализовано в `supabase/schema.sql`)
6. Очистить `lastLoginEmail` после входа
7. Замапить Supabase error codes в общие сообщения
8. Self-hosted шрифты
9. Удалить неиспользуемые пакеты SDK
