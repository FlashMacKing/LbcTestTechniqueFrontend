import { expect, test as base } from '@playwright/test'
import { MOCK_API_URL } from './servers'

interface MockApi {
  refuseWrites: () => Promise<void>
  acceptWrites: () => Promise<void>
  countMessages: (body: string) => Promise<number>
}

export const test = base.extend<{ mockApi: MockApi; pageErrors: string[] }>({
  // Every test starts from the original data
  mockApi: [
    async ({ request }, use) => {
      const post = async (path: string) => {
        const response = await request.post(`${MOCK_API_URL}/__test/${path}`)
        expect(response.ok()).toBe(true)
      }

      await post('reset')
      await use({
        refuseWrites: () => post('refuse-writes'),
        acceptWrites: () => post('accept-writes'),
        countMessages: async (body) => {
          const response = await request.get(`${MOCK_API_URL}/messages`)
          const messages: { body: string }[] = await response.json()

          return messages.filter((message) => message.body === body).length
        },
      })
    },
    { auto: true },
  ],
  // Script errors, hydration problems and resources blocked by the security headers fail the test
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = []

      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        // Expected when a test makes the API fail
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
          errors.push(message.text())
        }
      })

      await use(errors)
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
