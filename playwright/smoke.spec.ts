import { test, expect, type Page } from '@playwright/test'

const TEST_EMAIL = process.env.SMOKE_TEST_EMAIL
const TEST_PASSWORD = process.env.SMOKE_TEST_PASSWORD

if (!TEST_EMAIL || !TEST_PASSWORD) {
  throw new Error(
    'SMOKE_TEST_EMAIL and SMOKE_TEST_PASSWORD environment variables are required',
  )
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function login(page: Page) {
  // Fill email
  await page.getByLabel('Email', { exact: true }).fill(TEST_EMAIL)
  // Fill password
  await page.getByLabel('Пароль').fill(TEST_PASSWORD)
  // Click login button
  await page.getByRole('button', { name: /Войти/ }).click()
  // Wait for authentication to complete — user pill appears
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({
    timeout: 15_000,
  })
}

/**
 * Add a place by clicking on the map center area.
 * The Leaflet map click handler opens the "Новое место" modal.
 */
async function addPlace(page: Page, name: string, note: string) {
  // Click on the map center to trigger "add place"
  // The map pane is the left section of the layout grid
  const mapPane = page.locator('.map-pane')
  await mapPane.click({ position: { x: 300, y: 300 } })

  // Wait for modal to appear
  await expect(page.locator('.modal-backdrop')).toBeVisible({ timeout: 5_000 })

  // Fill name
  await page.getByLabel('Название').fill(name)
  // Fill note
  await page.getByLabel('Заметка').fill(note)
  // Save
  await page.getByRole('button', { name: 'Сохранить' }).click()

  // Modal should close
  await expect(page.locator('.modal-backdrop')).toBeHidden({ timeout: 5_000 })
}

// ─── Test 1: Full create → list → persist ──────────────────────────────────────

test('smoke: add place via map click, verify in list, persist after reload', async ({
  page,
}) => {
  // 1. Open login page
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Вход|Регистрация/ })).toBeVisible()

  // 2. Login
  await login(page)

  // 3. Verify main layout is visible
  await expect(page.getByRole('heading', { name: 'Хипстерская карта' })).toBeVisible()
  await expect(page.locator('.map-pane')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeVisible()

  // 4. Add a place by clicking on the map
  const placeName = `Smoke-тест ${Date.now()}`
  const placeNote = 'Это место добавлено Playwright smoke-тестом'
  await addPlace(page, placeName, placeNote)

  // 5. Verify place appears in the sidebar list
  // After save, the place card should be visible in the sidebar
  await expect(
    page.locator('.sidebar').getByText(placeName),
  ).toBeVisible({ timeout: 10_000 })

  // 6. Verify the counter updated
  await expect(page.getByText(/Отмечено 1 место/)).toBeVisible()

  // 7. Refresh page
  await page.reload({ waitUntil: 'networkidle' })

  // 8. Re-login after refresh (session persists in localStorage with Supabase)
  // Wait for auto-login via Supabase session persistence
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({
    timeout: 15_000,
  })

  // 9. Verify place still exists after reload
  await expect(
    page.locator('.sidebar').getByText(placeName),
  ).toBeVisible({ timeout: 10_000 })

  // 10. Verify the marker appeared on the map
  // Check that a marker is present (leaflet marker class)
  await expect(page.locator('.leaflet-marker-icon')).toBeVisible()
})

// ─── Test 2: Login with wrong password → error message ─────────────────────────

test('smoke: login with wrong password shows error', async ({ page }) => {
  await page.goto('/')

  // Fill wrong password
  await page.getByLabel('Email', { exact: true }).fill(TEST_EMAIL)
  await page.getByLabel('Пароль').fill('wrongpassword123')
  await page.getByRole('button', { name: /Войти/ }).click()

  // Should show error message
  await expect(
    page.locator('.login-error'),
  ).toBeVisible({ timeout: 10_000 })
})

// ─── Test 3: Add place → edit → verify update ──────────────────────────────────

test('smoke: add place, then edit it and verify changes', async ({ page }) => {
  // 1. Login
  await page.goto('/')
  await login(page)

  // 2. Add a new place
  const originalName = `Edit-test ${Date.now()}`
  await addPlace(page, originalName, 'Original note')

  // 3. Verify it appears in list
  await expect(page.locator('.sidebar').getByText(originalName)).toBeVisible({
    timeout: 10_000,
  })

  // 4. Click on the place card to select it
  const placeCard = page.locator('.sidebar').getByText(originalName).first()
  await placeCard.click()

  // 5. Click the edit button (pencil icon) — rendered inside the place card
  // The edit button is a button with a pencil-like icon inside the place__actions
  const editBtn = page.locator('.place__actions .button').first()
  await editBtn.click()

  // 6. Modal should open for editing
  await expect(page.locator('.modal-backdrop')).toBeVisible({ timeout: 5_000 })
  await expect(page.locator('.modal')).toContainText('Редактирование места')

  // 7. Update the name
  const editedName = `${originalName} (edited)`
  await page.getByLabel('Название').fill(editedName)
  await page.getByRole('button', { name: 'Сохранить' }).click()

  // 8. Modal closes
  await expect(page.locator('.modal-backdrop')).toBeHidden({ timeout: 5_000 })

  // 9. Verify updated name appears in list
  await expect(page.locator('.sidebar').getByText(editedName)).toBeVisible({
    timeout: 10_000,
  })
})
