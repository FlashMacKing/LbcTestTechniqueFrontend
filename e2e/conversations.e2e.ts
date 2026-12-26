import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const getConversation = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) })
const getMessageField = (page: Page) => page.getByRole('textbox', { name: 'Votre message' })
const getSendButton = (page: Page) => page.getByRole('button', { name: 'Envoyer' })
const getMessages = (page: Page) => page.getByRole('region', { name: 'Messages' })

test('reads a conversation from the list', async ({ page, isMobile }) => {
  await page.goto('/')
  await expect(page.getByRole('listitem')).toHaveText([/Elodie/, /Jeremie/, /Patrick/])

  await getConversation(page, 'Patrick').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Patrick' })).toBeVisible()
  await expect(getMessages(page)).toContainText('premier message de la seconde conversation')

  // Side by side on a computer, one screen at a time on a phone
  if (isMobile) {
    await expect(getConversation(page, 'Elodie')).toBeHidden()
    await page.getByRole('link', { name: 'Retour à mes conversations' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Mes conversations' })).toBeVisible()
  }

  await expect(getConversation(page, 'Elodie')).toBeVisible()
})

test('sends a message only once', async ({ page, mockApi }) => {
  await page.goto('/conversations/2')
  await getMessageField(page).fill('Toujours disponible ?')
  await getSendButton(page).dblclick()

  await expect(getMessages(page).getByText('Toujours disponible ?')).toHaveCount(1)
  await expect(getMessageField(page)).toHaveValue('')

  await page.reload()
  await expect(getMessages(page).getByText('Toujours disponible ?')).toHaveCount(1)
  expect(await mockApi.countMessages('Toujours disponible ?')).toBe(1)
})

test('keeps the text when a message cannot be sent', async ({ page, mockApi }) => {
  await mockApi.refuseWrites()
  await page.goto('/conversations/2')
  await getMessageField(page).fill('À samedi !')
  await getSendButton(page).click()

  await expect(page.getByText('Message non envoyé à cause d’un problème technique.')).toBeVisible()
  await expect(getMessageField(page)).toHaveValue('À samedi !')

  await mockApi.acceptWrites()
  await getSendButton(page).click()
  await expect(getMessages(page).getByText('À samedi !')).toHaveCount(1)
  expect(await mockApi.countMessages('À samedi !')).toBe(1)
})

test('starts a conversation, then opens the same one again', async ({ page }) => {
  // Loads the page and its scripts: the people are buttons, which do nothing before
  await page.goto('/conversations/new', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Camille' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Camille' })).toBeVisible()
  await expect(page.getByText('Aucun message')).toBeVisible()
  const { pathname } = new URL(page.url())
  expect(pathname).toMatch(/^\/conversations\/\d+$/)

  await page.goto('/conversations/new', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Camille' }).click()
  await expect(page).toHaveURL(pathname)
})
