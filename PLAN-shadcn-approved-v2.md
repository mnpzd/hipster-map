# План перехода на shadcn/ui v2.0 — СОГЛАСОВАНО

Дата: 16.11.2026
Статус: согласовано

## Что меняется

- Plain CSS → Tailwind CSS v4 + shadcn/ui компоненты
- Кастомные `.button` → `<Button variant="default|destructive">`
- Кастомный modal-backdrop → `<Dialog>` из @radix-ui
- Кастомные `<input>` / `<textarea>` / `<label>` → shadcn компоненты
- `window.confirm()` → `<AlertDialog>`
- CSS-переменные для цветовой схемы

## Зависимости

```
tailwindcss @tailwindcss/vite
@radix-ui/react-slot
@radix-ui/react-dialog
@radix-ui/react-label
class-variance-authority clsx tailwind-merge
```

## Что НЕ меняется

- Компоновка: карта 2/3, список 1/3
- Данные: localStorage, ключ `hipster-map:v1`, тип `Place`
- Сценарии: клик → форма → маркер
- Тексты: всё на русском

## Риски

- shadcn CLI недоступен (нет npm в PATH DSH) → компоненты ставятся вручную
- Tailwind v4 + Vite 7 → совместимость
- React 19 → shadcn/ui v2 поддерживает
