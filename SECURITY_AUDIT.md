# Security Audit: Hipster Map

> Дата аудита: 2026-01-13
> Цель: подготовка к широкому доступу

---

## Критически важные (0)

Нет находок критического уровня.

---

## Высокий приоритет

### H1. Ключ Supabase опубликован в клиентском бандле

| Поле | Значение |
|---|---|
| **Файл** | `src/lib/api/supabase.ts:3-4` |
| **Суть** | `VITE_SUPABASE_PUBLISHABLE_KEY` — это на самом деле database API key — загружается в сборку JS и виден в page source |
| **Последствия** | Любой может извлечь ключ и обращаться к БД напрямую. Риск снижен только если RLS-политики корректно изолируют данные по `user_id` |
| **Приоритет** | **Высокий** |
| **Как проверить** | 1) Откройте DevTools → Sources → найдите `sb-hipster-map-auth-token` или supabase URL в бандле. 2) Проверьте RLS-политики в Supabase: `ALTER TABLE places ENABLE ROW LEVEL SECURITY;` — убедитесь, что есть политики `SELECT/INSERT/UPDATE/DELETE` по `user_id = auth.uid()` |
| **Исправление** | Это стандартная паттерн для Supabase — **не баг, а архитектурное решение**. Главное — убедиться что RLS строго настроен. Альтернатива: вынести все write-операции через Supabase Edge Functions с service-role key на сервере |

---

## Средний приоритет

### M1. Сессия хранится в localStorage (не HttpOnly)

| Поле | Значение |
|---|---|
| **Файл** | `src/lib/api/supabase.ts:15` |
| **Суть** | JWT-токен хранится в `localStorage` под ключом `sb-hipster-map-auth-token` |
| **Последствия** | Любой XSS-скрипт на странице может прочитать токен и украсть сессию |
| **Приоритет** | **Средний** |
| **Как проверить** | 1) Откройте DevTools → Application → Local Storage → найдите `sb-hipster-map-auth-token`. 2) Выполните `localStorage.getItem('sb-hipster-map-auth-token')` в консоли — должен вернуть JWT |
| **Исправление** | Использовать cookie-based sessions (Supabase поддерживает `cookies` strategy вместо `localStorage`). Требуется минимальная серверная прослойка для установки `HttpOnly; Secure; SameSite=Strict` cookies |

### M2. Нет Content-Security-Policy

| Поле | Значение |
|---|---|
| **Файл** | `index.html` (отсутствует) |
| **Суть** | Нет `<meta http-equiv="Content-Security-Policy">` тега |
| **Последствия** | Браузер не ограничивает загрузку скриптов/ресурсов. При любом XSS-векторе атакующий может загрузить что угодно |
| **Приоритет** | **Средний** |
| **Как проверить** | Откройте DevTools → Application → Security — увидите «No CSP detected» |
| **Исправление** | Добавить meta-тег: `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://tile.openstreetmap.org; connect-src https://*.supabase.co">` |

### M3. Слабая политика паролей

| Поле | Значение |
|---|---|
| **Файл** | `src/components/LoginPage.tsx:127` |
| **Суть** | Минимальная длина пароля — 6 символов, нет требований к сложности |
| **Последствия** | Пароли типа `123456` или `qwerty` принимаются без предупреждения |
| **Приоритет** | **Средний** |
| **Как проверить** | 1) Зарегистрируйте аккаунт с паролем `123456`. 2) Он должен быть принят |
| **Исправление** | Минимум 12 символов + проверка сложности через Supabase Auth extensions или Edge Function. Показать пользователю индикатор силы пароля |

### M4. Нет rate limiting на клиенте

| Поле | Значение |
|---|---|
| **Файл** | `src/context/AuthContext.tsx`, `src/components/LoginPage.tsx` |
| **Суть** | Нет ограничений на количество попыток входа/регистрации |
| **Последствия** | Атакующий может перебирать пароли без задержек |
| **Приоритет** | **Средний** |
| **Как проверить** | 1) Откройте Login page. 2) 100 раз нажмите «Войти» с разными паролями — запросы должны уходить мгновенно |
| **Исправление** | Добавить на клиенте debounce/throttle (макс. 5 попыток/мин + увеличивающаяся задержка). На сервере — Supabase имеет встроенные rate limits, но стоит проверить настройки в Dashboard |

### M5. Примечания без серверной валидации длины

| Поле | Значение |
|---|---|
| **Файл** | `src/components/PlaceFormModal.tsx:92` (maxLength=200 на клиенте) |
| **Суть** | Ограничение в 200 символов — только HTML-атрибут. Supabase может принимать больше |
| **Последствия** | Прямой API-вызов может вставить note любой длины |
| **Приоритет** | **Средний** |
| **Как проверить** | 1) Откройте Supabase Dashboard → Table Editor → places. 2) Попробуйте вставить note > 200 символов напрямую в БД |
| **Исправление** | Добавить CHECK-ограничение в Supabase: `ALTER TABLE places ADD CONSTRAINT note_max_length CHECK (char_length(note) <= 200);` |

> **Примечание:** В `supabase/schema.sql` уже есть `check (char_length(note) <= 200)` для поля `note` — ограничение действует на уровне БД.

---

## Низкий приоритет

### L1. Email сохраняется в localStorage

| Поле | Значение |
|---|---|
| **Файл** | `src/components/LoginPage.tsx:25,45,108` |
| **Суть** | `lastLoginEmail` хранится в localStorage, очищается только при успешном входе |
| **Последствия** | На общемся компьютере email пользователя виден даже при неудачном входе |
| **Приоритет** | **Низкий** |
| **Как проверить** | Удалите cookie/session, откройте login page в incognito — поле email должно быть пустым. Повторите вход с неправильным паролем — email останется |
| **Исправление** | Очищать `lastLoginEmail` при каждом вводе, а только при успехе. Или использовать sessionStorage |

### L2. Ошибки API могут раскрыть внутреннюю информацию

| Поле | Значение |
|---|---|
| **Файл** | `src/lib/api/places.ts` (перехват ошибок) |
| **Суть** | Raw-сообщения Supabase (`error.message`) прокидываются в `ApiError` |
| **Последствия** | Supabase может вернуть имена таблиц, колонок, коды ограничений |
| **Приоритет** | **Низкий** |
| **Как проверить** | 1) Создайте место с пустым name. 2) Посмотрите ошибку в консоли DevTools → Network — может содержать детали схемы БД |
| **Исправление** | Создать маппинг Supabase error codes → общие сообщения: `PGRST116 → «Не удалось добавить место»`. Не прокидывать raw message напрямую |

### L3. Google Fonts отправляет IP наружу

| Поле | Значение |
|---|---|
| **Файл** | `index.html:7-8` |
| **Суть** | `preconnect` к `fonts.googleapis.com` и `fonts.gstatic.com` |
| **Последствия** | Google получает IP и User-Agent каждого посетителя |
| **Приоритет** | **Низкий** |
| **Как проверить** | 1) Откройте Network tab. 2) Перезагрузите страницу — увидите запросы к `fonts.googleapis.com` |
| **Исправление** | Заменить на self-hosted шрифт (скопировать `.woff2` в `public/`), или использовать CSS `@font-face` с локальной ссылкой |

### L4. Лишние пакеты Supabase SDK

| Поле | Значение |
|---|---|
| **Файл** | `package.json` (dependencies) |
| **Суть** | Установлены `@supabase/storage-js`, `@supabase/functions-js`, `@supabase/realtime-js`, `@supabase/phoenix-js` — но не используются |
| **Последствия** | Увеличен размер бандла, расширена поверхность атаки |
| **Приоритет** | **Низкий** |
| **Как проверить** | `grep -r "storage\|functions\|realtime\|phoenix" src/` — если ничего не найдено, пакеты не используются |
| **Исправление** | `pnpm remove @supabase/storage-js @supabase/functions-js @supabase/realtime-js @supabase/phoenix-js` |

---

## Информационные

| # | Описание |
|---|---|
| I1 | Ограничений на категории нет (по PRD §9) — **OK** |
| I2 | OSМ tiles без API-ключа — **OK** (общепринято) |
| I3 | Leaflet 1.9.4 — зрелая библиотека, нет известных уязвимостей |
| I4 | Тестовые учётные данные в `.env.example` — это шаблон, не секрет |
| I5 | CSRF не реализован — **OK** (используются JWT в localStorage, не cookies) |
| I6 | React автоматически экранирует JSX — XSS через user input невозможен |
| I7 | Данные localStorage (`hipster-map:v1`) содержат только name/note/coords — не являются критичными секретами |

---

## Сводка

| Приоритет | Кол-во | Ключевые проблемы |
|---|---|---|
| **Высокий** | 1 | Supabase key в клиентском бандле (нужно проверить RLS) |
| **Средний** | 5 | Сессия в localStorage, нет CSP, слабый пароль, нет rate limiting, нет серверной валидации note |
| **Низкий** | 4 | Email в localStorage, leak error details, Google Fonts, лишние пакеты |
| **Инфо** | 7 | Архитектурные решения, которые работают корректно |

---

## Предложенный порядок исправлений

1. **Проверить RLS-политики Supabase** (High — критично для защиты данных)
2. **Добавить CSP meta-тег** (Medium — основная защита от XSS)
3. **Усилить политику паролей до 12 символов** (Medium)
4. **Добавить rate limiting на клиенте** (Medium)
5. **Добавить CHECK-ограничение на note в БД** (Medium) — уже реализовано в `supabase/schema.sql`
6. **Очистить `lastLoginEmail`** (Low)
7. **Замапить Supabase error codes** (Low)
8. **Self-hosted шрифты** (Low)
9. **Удалить лишние пакеты** (Low)
