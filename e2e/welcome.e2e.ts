import { createUserCookie, expect, test } from './fixtures'

test.use({ user: null })

test('asks who the visitor is, then opens their conversations', async ({ page }) => {
  await page.goto('/conversations/1')
  await expect(page).toHaveURL(/:\d+\/welcome$/)
  await expect(page.getByRole('heading', { level: 1, name: /Qui êtes-vous/ })).toBeVisible()
  await page.getByRole('button', { name: 'Je suis Elodie' }).click()

  await expect(page).toHaveURL(/:\d+\/$/)
  await expect(page.getByRole('navigation', { name: 'Conversations' }).getByRole('listitem')).toHaveText([/Thibaut/])

  // The next visit
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Elodie (changer de personne)' })).toBeVisible()
})

test('changes person', async ({ page, context }) => {
  await context.addCookies([createUserCookie('1:Thibaut')])
  await page.goto('/')
  await page.getByRole('link', { name: 'Thibaut (changer de personne)' }).click()
  await expect(page.getByRole('button', { name: 'Je suis toujours Thibaut' })).toBeVisible()
  await page.getByRole('button', { name: 'Je suis Patrick' }).click()

  await expect(page.getByRole('link', { name: 'Patrick (changer de personne)' })).toBeVisible()
  // This conversation is not one of theirs
  const response = await page.goto('/conversations/1')
  expect(response?.status()).toBe(404)
})

test('keeps the language of the visitor', async ({ page }) => {
  await page.goto('/en/welcome')
  await page.getByRole('button', { name: 'I am Camille' }).click()

  await expect(page).toHaveURL(/\/en$/)
  await expect(page.getByText('No conversations')).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('opens the conversations of the chosen person', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Je suis Jeremie' }).click()

    await expect(page.getByRole('link', { name: /^Thibaut/ }).first()).toBeVisible()
  })
})
