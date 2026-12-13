# Инструкции проекта — Hipster Map

## Что читать перед изменениями

1. **[PRD.md](PRD.md)** — источник истины по продукту. Приоритет над любым другим файлом.
2. **[DESIGN.md](DESIGN.md)** — цветовая палитра, типографика, размеры, правила компонентов.
3. **[SESSION-PROMPT.md](SESSION-PROMPT.md)** — актуальное состояние: что работает, что сломано, противоречия.
4. **[PLAN-migration-server.md](PLAN-migration-server.md)** — план серверной миграции, схема БД, API-эндпоинты.
5. **[AGENTS.md](AGENTS.md)** — эти инструкции (окружение, команды, проверки).

### Приоритеты и конфликты

| Файл | Когда читать | Приоритет |
|---|---|---|
| PRD.md | Требования, сценарии, ограничения | **Высший** — если DESIGN.md расходятся с PRD, менять DESIGN.md |
| DESIGN.md | Стили, цвета, размеры, компоненты | Высокий — если меняются визуальные правила, обновлять DESIGN.md |
| SESSION-PROMPT.md | Конкретные unresolved-вопросы | Использовать как контекст, не как требование |

**Правила конфликтов:**
- PRD > DESIGN.md > SESSION-PROMPT.md
- Если DESIGN.md запрещает тень, но пользователь просит — обновить DESIGN.md (раздел Do's/Don'ts) и записать в SESSION-PROMPT.md
- Если в PRD §9 сказано "не реализовывать без согласования" — не трогать эти функции
- Если SESSION-PROMPT.md описывает противоречие — устранить противоречие и обновить все три файла

## Как запускать

Node/pnpm нет в PATH. Используй полные пути:

```
# Запуск dev-сервера (фоновая задача!)
C:\Users\user\AppData\Local\Programs\GIGACODE\resources\nodejs\node.exe node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5173

# Проверка типов
C:\Users\user\AppData\Local\Programs\GIGACODE\resources\nodejs\node.exe node_modules\typescript\lib\tsc.js --noEmit --project tsconfig.json

# Сборка
C:\Users\user\AppData\Local\Programs\GIGACODE\resources\nodejs\node.exe node_modules\vite\bin\vite.js build
```

Dev-сервер всегда на `http://127.0.0.1:5173/`. Порт 58828 занят DSH GUI. Порт 5173 закреплён в `vite.config.ts`.

## Особенности проекта

### Архитектура

- **Одна страница**, без роутера. Всё стейт-менеджится через React hooks + AuthContext.
- **Режимы работы:**

| Переменная | Поведение |
|---|---|
| `VITE_API_URL` пустой (по умолчанию) | Mock-сервер в `src/lib/api/mock.ts`. Приложение работает полностью офлайн с демо-данными. |
| `VITE_API_URL=http://.../api` | Реальные fetch-запросы к бэкенду. Данные из PostgreSQL. |

- **Данные:** `usePlaces(userId)` переключается между API и localStorage в зависимости от `userId`.

### Mock-сервер

Когда `VITE_API_URL` не настроен, все API-запросы маршрутизируются на `src/lib/api/mock.ts`.

**Mock-маршруты:**

| Метод | Путь | Поведение |
|---|---|---|
| POST | `/api/auth/register` | Создаёт пользователя, возвращает `{ user, token }`. 409 если email уже занят. Принимает опциональное поле `name`. |
| POST | `/api/auth/login` | Проверяет email+пароль, возвращает `{ user, token }`. 401 неверный пароль, 404 нет пользователя. |
| GET | `/api/auth/me` | Валидирует токен из Authorization header. 401 если токен недействителен. |
| POST | `/api/auth/logout` | Удаляет токен из сессии. |
| GET | `/api/places` | Возвращает места текущего пользователя (по токену). 401 если не авторизован. 404 → пустой массив. |
| POST | `/api/places` | Создаёт место текущего пользователя, генерирует UUID. |
| PATCH | `/api/places/:id` | Обновляет место текущего пользователя, возвращает 404 если не найден. |
| DELETE | `/api/places/:id` | Удаляет место текущего пользователя, возвращает 404 если не найден. |

**Демо-данные:**
- Пользователь (сразу после старта): `demo@hipster-map.local` / пароль `demo123456`, имя `Демо`
- Места: пустой массив при старте (seed only creates user, no places). Места добавляются через интерфейс.

**Хранение паролей в mock:** пароли хранятся как `btoa(password)` — это **НЕ хэш**, а base64-кодирование. Используется только для демонстрации. Никогда не используйте это для защиты данных.

**Persist:** все mock-данные (users, tokens, places) сохраняются в `localStorage` (ключи `mock:users:v1`, `mock:tokens:v1`, `mock:places:v1`) и восстанавливаются при перезагрузке страницы.

**Ограничения mock:**

| Что mock делает | Что mock НЕ делает |
|---|---|
| Хранит пользователей, токены и места в localStorage (ключи `mock:users:v1`, `mock:tokens:v1`, `mock:places:v1`) | Не отправляет email-подтверждение |
| Проверяет пароль при входе | Не хэширует пароль криптографически |
| Генерирует уникальный токен | Не реализует истечение токена, refresh-token |
| Не позволяет двойную регистрацию | Не блокирует аккаунты, не ограничивает попытки |
| Разные токены для разных пользователей | Не шифрует данные, не обеспечивает безопасность |
| Данные сохраняются в localStorage | Данные НЕ сбрасываются при перезагрузке страницы |

Mock-сервер хранит все данные в `localStorage` (ключи `mock:users:v1`, `mock:tokens:v1`, `mock:places:v1`). Данные **сохраняются при перезагрузке страницы**. При перезапуске dev-сервера данные **сохраняются** (persist в localStorage). Демо-пользователь (`demo@hipster-map.local`) создаётся автоматически только если хранилище пользователей пусто.

### Authentication

- **AuthProvider** (`src/context/AuthContext.tsx`): управляет состоянием `loading | authenticated | unauthenticated | conflict`. На маунте автоматически валидирует токен из `auth-token` в localStorage через `GET /auth/me`. При успехе — `authenticated`, при неудаче — `unauthenticated`.
- **Login page** (`src/components/LoginPage.tsx`): форма с переключением Вход/Регистрация без перезагрузки. Поле email — uncontrolled (ref + `localStorage` для обхода React 19 бага с `disabled={isProcessing}`). Поле имени опционально при регистрации. Поле пароля — controlled (useState), minLength 6. Кнопка показывает "Подключаюсь..." во время запроса.
- **User pill** (шапка): после логина отображается пилка с иконкой маркера (20×20), именем пользователя (цвет `on-surface`) и кнопкой «Выйти» (цвет `signal-red`). Пилка выровнена по правому краю карты.
- **Кнопка-ссылка** (`button-link`): используется на login page для переключения между Вход/Регистрация. Без фона и обводки, текст с подчёркиванием.
- **lastLoginEmail**: localStorage-ключ для восстановления email при повторном входе. Очищается при успешной авторизации.
- **Error handling**: 409 → «Пользователь с таким email уже существует», 401 → «Неверный пароль», 404 → «Пользователь не найден. Зарегистрируйтесь».

### Структура

```
src/
  types.ts                  — Place (id, name, note, lat, lng, userId, createdAt, updatedAt), User (id, email, name?), AuthState
  main.tsx                  — AuthProvider → AppWithAuth → App/LoginPage
  context/AuthContext.tsx   — login, register, logout, refresh (токен-валидация при маунте)
  App.tsx                   — layout (карта 2:1), модалка, selectedId, header с user pill
  index.css                 — DESIGN.md токены + layout + components + login
  mapIcon.ts                — L.Icon (обычный) + L.DivIcon (выбранный)
  hooks/usePlaces.ts        — CRUD с fallback на localStorage, обработка 404 как пустого массива
  components/
    MapView.tsx             — Leaflet карта, маркеры, авто-фокус, защита от клика при открытой модалке
    PlaceList.tsx           — PlaceList (пустое состояние + список) + PlaceListInner (сайдбар)
    PlaceFormModal.tsx      — модалка добавления/редактирования: Escape-закрытие, удаление с confirm(), валидация названия
    LoginPage.tsx           — страница входа/регистрации (uncontrolled email, controlled password)
  lib/api/
    client.ts               — fetch-обёртка + переключатель mock/real
    mock.ts                 — маршрутизация mock-запросов
    places.ts               — CRUD endpoints + isNotFoundError()
    auth.ts                 — login/register/logout/hasToken
    errors.ts               — ApiError класс
  components/ui/            — НЕ СОЗДАНА. CSS-классы используются напрямую (.button, .field, .modal и т.д.)
  assets/                   — marker-icon.png (48×48), marker-icon-2x.png (72×72)
```

### Ограничения дизайна

- **Категорий нет.** Не добавляй поле `category`, бейджи, цветовую кодировку.
- **Функции из §9 PRD** — только после согласования.
- **Тесты не пишем.**
- **Мобильная адаптация не нужна** — только десктоп.
- **Тени:** soft shadows / blur / glassmorphism — запрещены. Жёсткие offset-тени без blur — допустимы.
- **Маркеры:** кастомный PNG `src/assets/marker-icon.png` (48×48 px). Выбранный — зелёный круг `#a8d84f`.
- **Тайлы:** CSS-фильтр `sepia(0.2) hue-rotate(290deg) saturate(0.8) brightness(1.05)` на `.leaflet-tile-pane`.
- **Компоновка:** карта 2fr, список 1fr, gap 16px. Не менять.
- **Заметка в списке:** незаselectedые карточки показывают обрывок заметки (до 90 символов с `…`), selectedая — полную заметку.
- **Счётчик символов:** max 200; при ≥ 180 — оранжевый warning, при = 200 — красный danger + bold.
- **Модалка:** закрытие по Escape, валидация названия (пустое — ошибка), удаление с `window.confirm()`.
- **User pill:** отображается только при авторизации, выровнен по правому краю карты.

### Данные

- localStorage ключ: `hipster-map:v1` (для режима без сервера)
- Ключ авторизации: `auth-token`
- Если бэкенд есть — данные хранятся в PostgreSQL (см. PLAN-migration-server.md)

## Что проверять после доработки

1. `tsc --noEmit` — без ошибок. **Всегда.**
2. Dev-сервер запускается и не падает в консоли.
3. Основные сценарии:
   - Добавление места кликом по карте
   - Выбор места (маркер или строка списка) → зум до 16, подсветка
   - Редактирование → сохранение
   - Удаление → маркер и строка исчезают
4. Не ломать существующие CSS-классы и DESIGN.md стили.
5. Если меняется бэкенд — обновить mock-маршруты в `mock.ts` для синхронизации.

## Что обновлять при изменениях

Если изменилось поведение или добавлена функция:

1. **SESSION-PROMPT.md** — обновить секцию «Что работает сейчас».
2. **PLAN-*.md** — создать новый план-файл для масштабных изменений или дописать в существующий.
3. **PRD.md** — только если изменения затронули требования продукта (согласовать).
4. **DESIGN.md** — только если изменились визуальные правила (цвета, компоненты, layout).
5. **AGENTS.md** — если изменились команды, пути, структура файлов или окружение.

## GIGACODE-специфика

- Файл `.gigacode/settings.json` — настройки IDE-плагина, не менять.
- Файл `SESSION-PROMPT.md` — это «память сессии». Если что-то сломалось или есть несоответствия — пиши туда.
- Временные файлы `PLAN-v1.*.md` — архив прошлых доработок, не трогать.
