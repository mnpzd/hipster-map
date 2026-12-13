# План перехода на shadcn/ui v2.0

Дата: 16.11.2026
Статус: на согласовании

## Контекст

- Текущий проект: plain CSS, кастомные стили для всех UI-элементов.
- shadcn/ui — это коллекция React-компонентов на базе Radix UI, стилизованных через Tailwind CSS. Не npm-пакет, а copy-paste компоненты.
- CLI (`npx shadcn@latest add ...`) доступен при наличии Node.js + npm в PATH. В DSH-среде npm недоступен, поэтому компоненты ставятся вручную.
- **Ничего не меняем без согласования.** Компоновка, данные, сценарии — без изменений.

## Зависимости

### Tailwind CSS v4
- `@tailwindcss/vite` — плагин для Vite
- `tailwindcss` — сама библиотека
- `@tailwindcss/vite` v4 совместим с Vite 7

### shadcn/ui компоненты (Radix UI primitives)
| Компонент shadcn | Radix dependency |
|---|---|
| Button | `@radix-ui/react-slot` |
| Dialog | `@radix-ui/react-dialog` |
| Input | `@radix-ui/react-slot` |
| Textarea | `@radix-ui/react-slot` |
| Label | `@radix-ui/react-label` |
| Select | `@radix-ui/react-select` |

### Итого
```
tailwindcss @tailwindcss/vite
@radix-ui/react-slot
@radix-ui/react-dialog
@radix-ui/react-label
@radix-ui/react-select
class-variance-authority
clsx
tailwind-merge
```

## Что заменяем

### 1. Кнопки `.button` / `.button--primary` / `.button--danger`

**Сейчас:** кастомный CSS с `.button`, `.button--primary`, `.button--danger`

**shadcn/ui:** `<Button variant="default" />`, `<Button variant="destructive" />`
- `variant="default"` — тёмная кнопка (как текущий `button--primary`)
- `variant="destructive"` — красная кнопка (как текущий `button--danger`)
- Без variant — обычная серая (как текущий `.button`)

**Файл:** `src/components/ui/button.tsx`

### 2. Модальное окно (Dialog)

**Сейчас:** кастомный `modal-backdrop` + `modal` в `PlaceFormModal.tsx` с ручным overlay и z-index

**shadcn/ui:** `<Dialog>` из `@radix-ui/react-dialog`
- `<DialogTrigger>` — триггер открытия
- `<DialogContent>` — содержимое модального окна
- `<DialogHeader>`, `<DialogTitle>` — заголовок
- `<DialogFooter>` — кнопки внизу
- `<DialogOverlay>` — подложка

**Польза:** доступность (a11y), фокус-менеджмент, закрытие по Escape и Overlay (уже есть), prevent body scroll

**Файл:** будет использован в `PlaceFormModal.tsx`

### 3. Поля ввода (Input + Textarea + Label)

**Сейчас:** `field__input`, `field__input--textarea`, `field__label` — кастомный CSS

**shadcn/ui:**
- `<Input>` — стилизованный input
- `<Textarea>` — стилизованный textarea (с `maxLength` и счётчиком символов)
- `<Label>` — стилизованный label

**Польза:** фокус-стейт, бордеры, отступы из дизайн-системы

**Файлы:** `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/label.tsx`

### 4. Подтверждение удаления (AlertDialog)

**Сейчас:** `window.confirm('Удалить это место?')` — системный диалог

**shadcn/ui:** `<AlertDialog>` из `@radix-ui/react-dialog`
- `<AlertDialogTrigger>` — кнопка
- `<AlertDialogContent>` — контент
- `<AlertDialogTitle>` — заголовок
- `<AlertDialogDescription>` — описание
- `<AlertDialogAction>` — «Удалить»
- `<AlertDialogCancel>` — «Отмена»

**Польза:** не блокирует UI (в отличие от `window.confirm`), стилизован под приложение

**Файл:** встроен в `PlaceFormModal.tsx`

## Что НЕ меняется

- **Компоновка:** карта 2/3, список 1/3, шапка — без изменений
- **Данные:** `localStorage`, ключ `hipster-map:v1`, тип `Place` — без изменений
- **Сценарии:** клик по карте → модалка → маркер — без изменений
- **Функции:** addPlace, updatePlace, removePlace, usePlaces — без изменений
- **Тексты:** все переводы на русский остаются

## Стили

shadcn/ui использует CSS-переменные Tailwind для цветовой схемы:
- `--background`, `--foreground`
- `--primary`, `--primary-foreground`
- `--destructive`, `--destructive-foreground`
- `--muted`, `--muted-foreground`
- `--border`

Проект использует тёмно-серую схему (#1c1c1c для primary). Цвета из shadcn по умолчанию (чёрно-белые) близки — нужно лишь убедиться что `--primary` = `#1c1c1c`.

## Файлы проекта

### Создаются:
- `tailwind.config.css` (или `src/styles/globals.css`) — Tailwind v4 CSS с переменными
- `src/components/ui/button.tsx`
- `src/components/ui/input.tsx`
- `src/components/ui/textarea.tsx`
- `src/components/ui/label.tsx`

### Модифицируются:
- `package.json` — добавление зависимостей
- `vite.config.ts` — добавление `@tailwindcss/vite` плагина
- `src/index.css` → замена или добавление Tailwind directives
- `src/App.tsx` — импорт shadcn компонентов
- `src/components/PlaceFormModal.tsx` — замена кастомного модала на `<Dialog>`
- `src/components/MapView.tsx` — минимальные изменения (только если FAB или другие элементы)

## Риски
- Tailwind CSS v4 + Vite 7 — проверить совместимость
- Radix UI + React 19 — shadcn/ui v2 поддерживает React 19
- Размер бандла — Radix UI lightweight (tree-shakeable)
