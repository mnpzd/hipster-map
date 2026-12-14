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

  // Wait for authenticated state — logout button appears
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({
    timeout: 20_000,
  })
}

async function addPlace(page: Page, name: string, note: string) {
  const mapPane = page.locator('.map-pane')
  await expect(mapPane).toBeVisible({ timeout: 15_000 })

  // Клик в центр области карты — открывает модалку "Новое место"
  await mapPane.click({ position: { x: 300, y: 300 } })

  // Ждём модалку и поле названия
  await expect(page.locator('#place-name')).toBeVisible({ timeout: 10_000 })

  await page.locator('#place-name').fill(name)
  await page.locator('#place-note').fill(note)
  await page.getByRole('button', { name: 'Сохранить' }).click()

  // Модалка закрывается после сохранения
  await expect(page.locator('#place-name')).toBeHidden({ timeout: 10_000 })
}

// ─── Test 1: Full create → list → persist ──────────────────────────────────────

test('smoke: add place via map click, verify in list, persist after reload', async ({
  page,
}) => {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' })

  // 1. Login page visible
  await expect(page.getByRole('heading', { name: /Вход|Регистрация/ })).toBeVisible({
    timeout: 15_000,
  })

  // 2. Login
  await login(page)

  // 3. Main layout visible
  await expect(page.getByRole('heading', { name: 'Хипстерская карта' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.locator('.map-pane')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeVisible()

  // 4. Add place
  const placeName = `Smoke-тест ${Date.now()}`
  const placeNote = 'Это место добавлено Playwright smoke-тестом'
  await addPlace(page, placeName, placeNote)

  // 5. Place appears in sidebar
  await expect(page.locator('.sidebar').getByText(placeName)).toBeVisible({
    timeout: 15_000,
  })

  // 6. Counter has valid form (не привязываемся к числу 1, т.к. база может накапливать места)
  await expect(page.locator('.header__counter')).toContainText(
    /Отмечено \d+ (место|места|мест)/,
  )

  // 7. Reload page
  await page.reload({ waitUntil: 'domcontentloaded' })

  // 8. Session persists — logout button visible
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({
    timeout: 20_000,
  })

  // 9. Place still exists after reload
  await expect(page.locator('.sidebar').getByText(placeName)).toBeVisible({
    timeout: 15_000,
  })

  // 10. Marker appears on map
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

  // Ошибка входа отображается в .login-error (имеет role="alert")
  await expect(page.locator('.login-error')).toBeVisible({ timeout: 15_000 })
})

// ─── Test 3: Add place → edit → verify update ──────────────────────────────────

test('smoke: add place, then edit it and verify changes', async ({ page }) => {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' })
  await login(page)

  const originalName = `Edit-test ${Date.now()}`
  await addPlace(page, originalName, 'Original note')

  // Place appears in sidebar
  await expect(page.locator('.sidebar').getByText(originalName)).toBeVisible({
    timeout: 15_000,
  })

  // Select place card
  await page.locator('.sidebar').getByText(originalName).first().click()

  // Click "Изменить"
  await page.getByRole('button', { name: 'Изменить' }).click()

  // Modal opens for editing
  await expect(page.locator('#place-name')).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.modal')).toContainText('Редактирование места')

  // Update name
  const editedName = `${originalName} (edited)`
  await page.locator('#place-name').fill(editedName)
  await page.getByRole('button', { name: 'Сохранить' }).click()

  // Modal closes
  await expect(page.locator('#place-name')).toBeHidden({ timeout: 10_000 })

  // Updated name appears in sidebar
  await expect(page.locator('.sidebar').getByText(editedName)).toBeVisible({
    timeout: 15_000,
  })
})
