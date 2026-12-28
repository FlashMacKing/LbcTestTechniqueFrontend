import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'
import { APP_URL, APP_WITHOUT_API_URL } from './servers'
import { expect, test } from './fixtures'

const screens = [
  { name: 'welcome', path: '/welcome' },
  { name: 'welcome in English', path: '/en/welcome' },
  { name: 'welcome, after a failure', path: '/welcome?error=1' },
  { name: 'list', path: '/' },
  { name: 'conversation', path: '/conversations/1' },
  { name: 'new conversation', path: '/conversations/new' },
  { name: 'list in English', path: '/en' },
  { name: 'conversation in English', path: '/en/conversations/1' },
  { name: 'page not found', path: '/conversations/unknown' },
  { name: 'API down', path: APP_WITHOUT_API_URL },
  { name: 'welcome with the API down', path: `${APP_WITHOUT_API_URL}/welcome` },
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

for (const { name, path } of screens) {
  test(`stays readable with every comfort choice, on a 320 px screen: ${name}`, async ({ page, context }) => {
    await context.addCookies([{ name: 'comfort', value: 'x-large.readable.airy', url: APP_URL }])
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // Applied by the browser on the pages built in advance
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'x-large')
    expect(await getSidewaysScrollingElements(page)).toEqual([])
    expect(await getAccessibilityIssues(page)).toEqual([])
  })
}

test('has no detectable accessibility issue with more contrast', async ({ page }) => {
  await page.emulateMedia({ contrast: 'more' })
  await page.goto('/conversations/1')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(0, 0, 0)')
  expect(await getAccessibilityIssues(page)).toEqual([])
})

test('keeps the comfort menu visible when the window gets narrow', async ({ page }) => {
  // A phone held sideways, then turned: the header is not displayed any more
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/conversations/2', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Confort de lecture' }).click()
  await page.setViewportSize({ width: 390, height: 844 })

  const menu = page.getByRole('dialog', { name: 'Confort de lecture' })
  await menu.getByRole('button', { name: 'Fermer' }).click()
  await expect(menu).toBeHidden()
  await page.getByRole('textbox', { name: /^Votre message à/ }).click()
  await expect(page.getByRole('textbox', { name: /^Votre message à/ })).toBeFocused()
})

test('changes the comfort settings with the keyboard, and keeps them', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no Tab key')

  await page.goto('/', { waitUntil: 'networkidle' })
  const button = page.getByRole('button', { name: 'Confort de lecture' })
  await button.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('dialog', { name: 'Confort de lecture' })
  await expect(menu).toBeVisible()
  expect(await getAccessibilityIssues(page)).toEqual([])

  await menu.getByRole('radio', { name: 'Normale' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(button).toBeFocused()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large')
})

test('has no detectable accessibility issue: message not sent', async ({ page, mockApi }) => {
  await mockApi.refuseWrites()
  await page.goto('/conversations/2')
  await page.getByRole('textbox', { name: /^Votre message à/ }).fill('À samedi !')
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

  const messageField = page.getByRole('textbox', { name: /^Votre message à/ })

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
