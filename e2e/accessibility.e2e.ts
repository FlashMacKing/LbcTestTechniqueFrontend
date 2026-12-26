import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'
import { APP_WITHOUT_API_URL } from './servers'
import { expect, test } from './fixtures'

const screens = [
  { name: 'list', path: '/' },
  { name: 'conversation', path: '/conversations/1' },
  { name: 'new conversation', path: '/conversations/new' },
  { name: 'page not found', path: '/conversations/unknown' },
  { name: 'API down', path: APP_WITHOUT_API_URL },
]

const getAccessibilityIssues = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()

  // Short enough to read in the report
  return violations.map(({ id, help, nodes }) => ({ id, help, elements: nodes.map(({ target }) => target.join(' ')) }))
}

// The page itself, and the areas that scroll on their own, such as the messages
const getSidewaysScrollingElements = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('*'))
      .filter((element) => {
        const canScroll = element === document.documentElement || /auto|scroll/.test(getComputedStyle(element).overflowX)

        return canScroll && element.scrollWidth > element.clientWidth
      })
      .map((element) => `${element.tagName} ${element.getAttribute('aria-label') ?? element.className}`),
  )

for (const { name, path } of screens) {
  test(`has no detectable accessibility issue: ${name}`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await getAccessibilityIssues(page)).toEqual([])
  })

  test(`fits a 320 px screen without scrolling sideways: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await getSidewaysScrollingElements(page)).toEqual([])
  })
}

test('has no detectable accessibility issue: message not sent', async ({ page, mockApi }) => {
  await mockApi.refuseWrites()
  await page.goto('/conversations/2')
  await page.getByRole('textbox', { name: 'Votre message' }).fill('À samedi !')
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await expect(page.getByText('Message non envoyé')).toBeVisible()
  expect(await getAccessibilityIssues(page)).toEqual([])
})

test('works with the keyboard only', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no Tab key')

  const tabTo = async (target: Locator) => {
    for (let count = 0; count < 20; count += 1) {
      await page.keyboard.press('Tab')

      if (await target.evaluate((element) => element === document.activeElement)) {
        return
      }
    }

    throw new Error(`The Tab key never reached ${target}`)
  }

  const messageField = page.getByRole('textbox', { name: 'Votre message' })

  await page.goto('/', { waitUntil: 'networkidle' })
  await tabTo(page.getByRole('link', { name: /^Patrick/ }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Patrick' })).toBeVisible()

  await tabTo(page.getByRole('link', { name: 'Aller à la conversation' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Patrick' })).toBeFocused()

  await tabTo(messageField)
  await page.keyboard.type('Bonjour Patrick')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('region', { name: 'Messages' }).getByText('Bonjour Patrick')).toBeVisible()
  await expect(messageField).toBeFocused()
})
