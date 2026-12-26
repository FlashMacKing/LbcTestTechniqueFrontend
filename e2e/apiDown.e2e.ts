import { APP_WITHOUT_API_URL } from './servers'
import { expect, test } from './fixtures'

test.use({ baseURL: APP_WITHOUT_API_URL })

test('explains that the conversations are unavailable', async ({ page }) => {
  const response = await page.goto('/')

  expect(response?.status()).toBe(503)
  await expect(page.getByText('Vos conversations sont indisponibles')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible()
})

test('explains that a conversation is unavailable', async ({ page }) => {
  const response = await page.goto('/conversations/2')

  expect(response?.status()).toBe(503)
  await expect(page.getByText('Cette conversation est indisponible')).toBeVisible()
})
