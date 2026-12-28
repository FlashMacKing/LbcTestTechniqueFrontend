import { expect, test } from './fixtures'

test('changes the language and remembers it', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await page.getByRole('link', { name: 'English' }).click()

  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('searchbox', { name: 'Search for a person' })).toBeVisible()
  await expect(page.getByText('7 July 2021').first()).toBeVisible()

  // The next visit
  await page.goto('/')
  await expect(page).toHaveURL(/\/en$/)

  // The other screens stay in English
  await page.getByRole('link', { name: /^Patrick/ }).click()
  await expect(page).toHaveURL(/\/en\/conversations\/2$/)
  await page.getByRole('textbox', { name: 'Your message to Patrick' }).fill('Still available?')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('region', { name: 'Messages' }).getByRole('heading', { name: 'today' })).toBeVisible()
})

test('keeps the message being written when the language changes', async ({ page, isMobile }) => {
  test.skip(isMobile, 'On a phone, an open conversation has no header')
  await page.goto('/en/conversations/2', { waitUntil: 'networkidle' })
  await page.getByRole('textbox', { name: 'Your message to Patrick' }).fill('À samedi !')
  await page.getByRole('link', { name: 'Français' }).click()

  await expect(page).toHaveURL(/:\d+\/conversations\/2$/)
  await expect(page.getByRole('textbox', { name: 'Votre message à Patrick' })).toHaveValue('À samedi !')
})

test('keeps the new language when going back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'On a phone, an open conversation has no header')
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('link', { name: /^Patrick/ }).click()
  // Before that, the language link still leads to the list
  await expect(page.getByRole('heading', { level: 1, name: 'Patrick' })).toBeVisible()
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en\/conversations\/2$/)
  await page.goBack()

  await expect(page).toHaveURL(/\/en$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Messages' })).toBeVisible()
  await expect(page.getByRole('searchbox', { name: 'Search for a person' })).toBeVisible()
})

test.describe('with a browser in English', () => {
  // Not en-GB: a real browser then also asks for en, but Playwright does not
  test.use({ locale: 'en' })

  test('opens in English on the first visit', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveURL(/\/en$/)
    await expect(page.getByRole('link', { name: 'New conversation' })).toBeVisible()
  })
})

test('shows the page not found in English', async ({ page }) => {
  await page.goto('/en/conversations/unknown')

  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to my conversations' })).toHaveAttribute('href', '/en')
})
