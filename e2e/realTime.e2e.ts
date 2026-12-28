import type { BrowserContextOptions, Page } from '@playwright/test'
import { createUserCookie, expect, test } from './fixtures'
import { APP_URL, MOCK_API_URL } from './servers'

const getMessages = (page: Page) => page.getByRole('region', { name: 'Messages' })

const send = async (page: Page, text: string) => {
  await page.getByRole('textbox', { name: /^Votre message à/ }).fill(text)
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await expect(getMessages(page).getByText(text)).toBeVisible()
}

// Thibaut uses "page". Jeremie has another browser, with its own cookies
const jeremie = test.extend<{ jeremie: Page }>({
  jeremie: async ({ browser, contextOptions }, provide) => {
    const context = await browser.newContext({ ...(contextOptions as BrowserContextOptions), baseURL: APP_URL, locale: 'fr-FR' })
    await context.addCookies([createUserCookie('2:Jeremie')])
    await provide(await context.newPage())
    await context.close()
  },
})

jeremie('two people talk without loading the page again', async ({ page, jeremie: other }) => {
  await page.goto('/conversations/1')
  await other.goto('/conversations/1')

  await send(page, 'Toujours disponible ?')
  await expect(getMessages(other).getByText('Toujours disponible ?')).toBeVisible()
  // For screen readers
  await expect(other.getByRole('status').filter({ hasText: 'Thibaut, Toujours disponible ?' })).toBeAttached()

  await send(other, 'Oui, passez samedi.')
  await expect(getMessages(page).getByText('Oui, passez samedi.')).toHaveCount(1)
  await expect(getMessages(page).getByText('Toujours disponible ?')).toHaveCount(1)
})

jeremie('marks the conversation that receives a message in the list', async ({ page, jeremie: other }) => {
  await page.goto('/')
  await expect(page.getByRole('listitem').first()).toHaveText(/Elodie/)
  await other.goto('/conversations/1')
  await send(other, 'Bonjour Thibaut')

  await expect(page.getByRole('listitem').first()).toHaveText(/Jeremie.*Nouveau message/)
  await page.getByRole('link', { name: /^Jeremie/ }).click()
  await expect(getMessages(page).getByText('Bonjour Thibaut')).toBeVisible()
  await expect(page.getByText('Nouveau message,')).toHaveCount(0)
})

jeremie('does not mark my own messages, nor a conversation without a message', async ({ page, context, jeremie: other }) => {
  const list = await context.newPage()
  await list.goto('/')
  await page.goto('/conversations/1')
  await send(page, 'Écrit dans un autre onglet')
  await expect(list.getByRole('listitem').first()).toHaveText(/Jeremie/)
  await expect(list.getByText('Nouveau message')).toHaveCount(0)

  await other.goto('/conversations/new', { waitUntil: 'networkidle' })
  await other.getByRole('button', { name: /^Patrick/ }).click()
  await expect(other.getByRole('heading', { level: 1, name: 'Patrick' })).toBeVisible()
  await expect(other.getByText('Nouveau message')).toHaveCount(0)
})

test('keeps what is being written when a message arrives, even one written in the data directly', async ({ page, request }) => {
  await page.goto('/conversations/1')
  const field = page.getByRole('textbox', { name: 'Votre message à Jeremie' })
  await field.fill('Je réfléchis')

  // Another server, or someone who works on the data: the app is not told
  await request.post(`${MOCK_API_URL}/messages`, {
    data: { conversationId: 1, authorId: 2, timestamp: Math.floor(Date.now() / 1000), body: 'Alors ?' },
  })

  await expect(getMessages(page).getByText('Alors ?')).toBeVisible()
  await expect(field).toHaveValue('Je réfléchis')
  await expect(field).toBeFocused()
})

test('refuses to write for someone else after a change in another tab', async ({ page, context, mockApi }) => {
  await page.goto('/conversations/1')
  await context.addCookies([createUserCookie('2:Jeremie')])
  await page.getByRole('textbox', { name: 'Votre message à Jeremie' }).fill('Qui suis-je ?')
  await page.getByRole('button', { name: 'Envoyer' }).click()

  await expect(page.getByText('Une autre personne a été choisie')).toBeVisible()
  expect(await mockApi.countMessages('Qui suis-je ?')).toBe(0)
})
