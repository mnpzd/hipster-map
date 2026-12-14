import { test, expect, type Page } from '@playwright/test'

const BASE_URL = process.env.SMOKE_TEST_URL || 'https://mnpzd.github.io/hipster-map/'
const TEST_EMAIL = process.env.SMOKE_TEST_EMAIL
const TEST_PASSWORD = process.env.SMOKE_TEST_PASSWORD

if (!TEST_EMAIL || !TEST_PASSWORD) {
  throw new Error(
    'SMOKE_TEST_EMAIL and SMOKE_TEST_PASSWORD environment variables are required',
  )
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function login(page: Page) {
  await page.locator('#login-email').waitFor({ state: 'visible', timeout: 15_000 })
  await page.locator('#login-email').fill(TEST_EMAIL!)
  await page.locator('#login-password').fill(TEST_PASSWORD!)
  await page.locator('button[type="submit"]').click()

  // Ждём кнопку "Выйти" — значит, вошли
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({
    timeout: 20_000,
  })
}

async function addPlace(page: Page, name: string, note: string) {
  // Карта Leaflet всегда имеет класс .leaflet-container
  const map = page.locator('.leaflet-container').first()
  await expect(map).toBeVisible({ timeout: 15_000 })

  // Кликаем в центр карты, чтобы открыть модалку "Новое место"
  await map.click()

  // Ждём поле названия в модалке
  await expect(page.locator('#place-name')).toBeVisible({ timeout: 10_000 })

  await page.locator('#place-name').fill(name)
  await page.locator('#place-note').fill(note)
  await page.getByRole('button', { name: 'Сохранить' }).click()

  // Модалка закрылась
  await expect(page.locator('#place-name')).toBeHidden({ timeout: 10_000 })
}

// ─── Test 1: Full create → list → persist ──────────────────────────────────────

test('smoke: add place via map click, verify in list, persist after reload', async ({
  page,
}) => {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { name: /Вход|Регистрация/ })).toBeVisible({
    timeout: 15_000,
  })

  await login(page)

  // Проверяем, что открылся основной экран
  await expect(page.getByRole('heading', { name: 'Хипстерская карта' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.locator('.leaflet-container').first()).toBeVisible({
    timeout: 15_000,
  })

  // Добавляем место
  const placeName = `Smoke-тест ${Date.now()}`
  const placeNote = 'Это место добавлено Playwright smoke-тестом'
  await addPlace(page, placeName, placeNote)

  // Место появилось на странице (в списке)
  await expect(page.getByText(placeName).first()).toBeVisible({ timeout: 15_000 })

  // Счётчик отображается в правильной форме
  await expect(page.locator('.header__counter')).toContainText(
    /Отмечено \d+ (место|места|мест)/,
  )

  // Перезагрузка страницы
  await page.reload({ waitUntil: 'domcontentloaded' })

  // Сессия сохранилась
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({
    timeout: 20_000,
  })

  // Место осталось после перезагрузки
  await expect(page.getByText(placeName).first()).toBeVisible({ timeout: 15_000 })

  // Маркер на карте есть
  await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible({
    timeout: 15_000,
  })
})

// ─── Test 2: Login with wrong password → error message ─────────────────────────

test('smoke: login with wrong password shows error', async ({ page }) => {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' })

  await page.locator('#login-email').waitFor({ state: 'visible', timeout: 15_000 })
  await page.locator('#login-email').fill(TEST_EMAIL!)
  await page.locator('#login-password').fill('wrongpassword123')
  await page.locator('button[type="submit"]').click()

  await expect(page.locator('.login-error')).toBeVisible({ timeout: 15_000 })
})

// ─── Test 3: Add place → edit → verify update ──────────────────────────────────

test('smoke: add place, then edit it and verify changes', async ({ page }) => {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' })
  await login(page)

  const originalName = `Edit-test ${Date.now()}`
  await addPlace(page, originalName, 'Original note')

  await expect(page.getByText(originalName).first()).toBeVisible({ timeout: 15_000 })

  // Выбираем место
  await page.getByText(originalName).first().click()

  // Кнопка "Изменить"
  await page.getByRole('button', { name: 'Изменить' }).click()

  await expect(page.locator('#place-name')).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.modal')).toContainText('Редактирование места')

  const editedName = `${originalName} (edited)`
  await page.locator('#place-name').fill(editedName)
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await expect(page.locator('#place-name')).toBeHidden({ timeout: 10_000 })
  await expect(page.getByText(editedName).first()).toBeVisible({ timeout: 15_000 })
})