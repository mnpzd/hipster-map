# DESIGN.md — Hipster Map
# Версия: alpha

---
version: alpha
name: Hipster Map
description: Мультяшная «хипстерская» карта личных мест — толстые обводки, крупные скругления, розово-лиловая палитра с салатовым акцентом, кастомные маркеры-PNG и розовый оттенок карт.
omitted:
  - section: Elevation & Depth
    reason: "Размытые тени не используются, иерархия — контуром и жёсткими смещёнными тенями без blur."
---

# Hipster Map — DESIGN.md

## Overview

Интерфейс — одно настольное «приложение» для одного человека: карта города слева (2/3 ширины), список отмеченных мест справа (1/3). Настроение — дружелюбное, слегка несерьёзное, «наклеечное»: как обложка зина или стикерпак. При этом экран должен читаться с первого взгляда и не мешать главному действию — ткнуть в карту и записать место.

Ключевые принципы:
- **Толстая обводка без теней.** Иерархия задаётся контуром 2–3 px. Мягкие тени, жёсткие смещённые тени, градиенты и glassmorphism — нет.
- **Крупные скругления.** Всё — «пилюли» и «карточки-таблетки», острых углов нет.
- **Плотно, но просторно.** Внутри карточек воздуха много, между блоками — тоже; мелкой текстовой «пыли» нет.
- **Один акцент на действие.** Красный — только текст «Удалить». Фиолетовый — обводки, шапка. Салатовый — подложка списка и счётчик. Розовый — выбранная карточка и оттенок тайлов карты.
- **Карта в палитре.** Тайлы карты окрашены CSS-фильтром в нежный розовый оттенок, чтобы вписываться в дизайн.

Интерфейс на русском, только desktop (мобильной адаптации в первой версии нет). Категорий, поиска, фильтров, фото, рейтингов, экспорта и мобильной версии нет — по PRD §5 и §9.

## Colors

Палитра построена на трёх пастельных подложках (лиловая, розовая, салатовая) и одном насыщенном фиолетовом для заголовков окон; красный — сигнальный.

- **Primary, индиго (#4A3BC0):** обводка шапки, фокус-обводка полей. Затемнён относительно референса, чтобы белый текст на нём проходил WCAG AA.
- **Primary deep, тёмно-фиолетовый (#2A1B4A):** обводки всех контейнеров, текст заголовка списка, кнопки-«пилюли».
- **Accent rose (#F2A7C3):** выбранная карточка в списке, фон подложки карты, нежные заливки.
- **Accent lime (#C6E86B):** подложка правой колонки (список) — всегда, независимо от наличия мест; фон счётчика. Не для текста.
- **Accent green (#a8d84f):** круг-подсветка вокруг выбранной метки на карте.
- **Signal red (#E23A2E):** текст кнопки «Удалить», сообщение об ошибке.
- **Surface (#FFF7FB):** фон страницы, фон модального окна, фон невыбранных карточек.
- **Surface muted (#EFE7F5):** шапка, поля ввода в покое.
- **On-surface (#1E1630):** основной текст.
- **On-surface muted (#6E6480):** обрывок заметки, подписи, счётчик символов.

```yaml
colors:
  primary: "#4A3BC0"
  primary-deep: "#2A1B4A"
  accent-rose: "#F2A7C3"
  accent-lime: "#C6E86B"
  accent-green: "#a8d84f"
  signal-red: "#E23A2E"
  surface: "#FFF7FB"
  surface-muted: "#EFE7F5"
  on-surface: "#1E1630"
  on-surface-muted: "#6E6480"
```

## Typography

Один гротеск с закруглёнными формами, как в референсе. Два веса: 700 для заголовков и названий, 400 для описаний. Заголовки окон — с плотным межбуквенным.

- **Заголовок страницы:** 24 px / 1.2, 700.
- **Заголовок окна (карта, список):** 18 px / 1.2, 700.
- **Название места в списке:** 16 px / 1.3, 700.
- **Заметка, обрывок:** 14 px / 1.45, 400.
- **Кнопки и подписи:** 14 px / 1, 700.
- **Счётчик в шапке:** 14 px / 1, 700.

```yaml
typography:
  page-title:
    fontFamily: Nunito, Manrope, system-ui, sans-serif
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.2
  window-title:
    fontFamily: Nunito, Manrope, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.01em
  place-name:
    fontFamily: Nunito, Manrope, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
  note-body:
    fontFamily: Nunito, Manrope, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  button-label:
    fontFamily: Nunito, Manrope, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
  counter:
    fontFamily: Nunito, Manrope, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1
```

## Layout

Фиксированная двухколоночная сетка: карта — 2/3 ширины, список — 1/3; шапка на всю ширину сверху. Отступы — шкала с шагом 4 px, основной ритм 8/16/24. Карта и список — отдельные «окна» с общей внешней рамкой; между ними зазор 16 px. Внутри карточек списка — padding 16 px; между карточками — 12 px. Шапка — высота по контенту с padding 12 px по вертикали и 24 px по горизонтали.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  card-padding: 16px
```

## Shapes

Всё скругляется крупно, острых углов нет. Карточки и окна — 20 px, кнопки и поля — «пилюля» (9999 px), маркеры — круг.

```yaml
rounded:
  sm: 8px
  md: 12px
  lg: 20px
  full: 9999px
```

## Components

- **Кнопка-«пилюля»:** белый фон, обводка 2 px `primary-deep`, текст `primary-deep`; при наведении — фон `surface-muted`; «Удалить» — текст `signal-red`, обводка `primary-deep` (красный только в тексте, чтобы не спорить с выбранной меткой).
- **Кнопка-ссылка (button-link):** без фона и обводки, текст `primary` с подчёркиванием; при наведении — `color-mix(in srgb, primary 85%, white)`. Используется для переключения Вход/Регистрация на странице логина.
- **Карточка места:** фон `surface`, обводка 2 px `primary-deep`, скругление `lg`, padding `card-padding`. Выбранная — фон `accent-rose`. Незаselectedая карточка показывает обрывок заметки (до 90 символов с `…`), выбранная — полную заметку целиком.
- **Окно (карта, список):** фон `surface`, обводка 3 px `primary-deep`, скругление `lg`; заголовок — полоса `primary` с белым текстом `window-title`, padding 12 px 16 px, скругление `lg`. Без стилизации под ОС: никаких «светофора» и трёх точек.
- **Заголовок окна (window-header):** цветной заголовок над картой и списком. Фон `primary`, белый текст, скругление `lg`, padding 12 px 16 px. CSS-класс: `.window__header`.
- **Поле ввода / textarea:** фон `surface-muted`, обводка 2 px `primary-deep`, скругление `md`, padding 12 px; фокус — обводка `primary` толщиной 2 px; ошибка — обводка `signal-red`.
- **Счётчик в шапке:** «пилюля» с обводкой 2 px `primary-deep`, фон `accent-lime`, текст `primary-deep`.
- **Модальное окно:** фон `surface`, обводка 3 px `primary-deep`, скругление `lg`, ширина ~480 px; подложка — `rgb(30 22 48 / 45%)`.
- **Пустое состояние:** текст `note-body` в `on-surface-muted`, по центру правой колонки. Салатовая подложка списка сохраняется и в пустом состоянии.
- **Счётчик символов в поле заметки:** `note-body` в `on-surface-muted` по умолчанию; при ≥ 180 символов — `#b45309` (оранжевый warning); при = 200 — `signal-red` + `font-weight: 700` (danger). Формат: `{note.length}/{NOTE_MAX_LENGTH}` (200). Справа под полем.
- **Пилка пользователя (header__user-pill):** отображается после авторизации. Фон `accent-rose`, обводка 2 px `primary-deep`, скругление `full`. Внутри: иконка маркера (20×20 px), имя пользователя (`on-surface`, как у заголовка страницы), кнопка «Выйти» (`signal-red`). Выравнивается по правому краю — совпадает с правым краем карты (одинаковый padding хедера и layout — 24 px).
- **Закрытие модалки по Escape:** модальное окно слушает `keydown` и вызывает `onCancel` при нажатии Escape.
- **Маркер на карте:** кастомный PNG (`marker.png`, 48×48 px), точка привязки — центр нижней грани. Выбранный маркер — тот же PNG, окружённый зелёным кругом (`accent-green`, 64 px, `::before` псевдоэлемент).

```yaml
components:
  button-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.full}"
    padding: 10px
  button-pill-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.signal-red}"
    rounded: "{rounded.full}"
    padding: 10px
  button-link:
    backgroundColor: "none"
    textColor: "{colors.primary}"
    border: "none"
    textDecoration: "underline"
    cursor: "pointer"
    padding: 4px 8px
  place-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
    boxShadow: "none"
  place-card-selected:
    backgroundColor: "{colors.accent-rose}"
  window-header:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 12px
  input-field:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 12px
  counter-pill:
    backgroundColor: "{colors.accent-lime}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.full}"
    padding: 6px
  user-pill:
    backgroundColor: "{colors.accent-rose}"
    textColor: "{colors.on-surface}"
    userNameColor: "{colors.on-surface}"
    borderColor: "{colors.primary-deep}"
    border: "2px solid {colors.primary-deep}"
    rounded: "{rounded.full}"
    padding: "6px 16px 6px 12px"
    child-icon: "20x20"
  character-counter:
    defaultColor: "{colors.on-surface-muted}"
    warningColor: "#b45309"
    warningThreshold: 180
    dangerColor: "{colors.signal-red}"
    dangerThreshold: 200
    dangerFontWeight: 700
  modal:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  map-tile-tint:
    css: "filter: sepia(0.2) hue-rotate(290deg) saturate(0.8) brightness(1.05);"
    selector: ".map .leaflet-tile-pane"
    note: "Применяется только к тайлам карты, не затрагивает маркеры и UI поверх карты."
```

## Do's and Don'ts

```yaml
# Do использовать custom PNG (marker.png) как иконку всех маркеров.
# Do использовать signal-red только для текста «Удалить».
# Do использовать accent-green (#a8d84f) как круг-подсветку вокруг выбранной метки.
# Do применять CSS-фильтр к .leaflet-tile-pane для розового оттенка тайлов карты.
# Don't красить карточки по категориям — категорий в продукте нет.
# Do задавать границы контуром 2–3 px.
# Don't использовать тени — box-shadow: none на всех элементах.
# Don't смешивать скругления: либо «пилюля», либо lg, промежуточных «чуть-чуть скруглённых» прямоугольников нет.
# Do держать контраст текста не ниже WCAG AA: on-surface на surface и surface-muted проходит; белый на primary-deep проверен.
# Don't использовать больше двух весов шрифта на экране.
# Do показывать пустое состояние «Пока ничего не отмечено — кликните на карту» тем же note-body в on-surface-muted.
# Do показывать зелёный круг (#a8d84f) вокруг выбранной метки.
# Don't стилизовать заголовки окон под ОС: без «светофора» и трёх точек.
# Don't добавлять мягкие тени, градиенты, blur и стеклянные эффекты.
# Don't использовать больше одного акцентного цвета на одном элементе.
# Do задавать пропорцию колонок как 2fr 1fr (карта : список).
```