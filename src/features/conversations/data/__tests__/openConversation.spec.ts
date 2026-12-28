/** @jest-environment node */
import { postToApp } from '@/shared/browserApi'
import { openConversation } from '../openConversation'

jest.mock('../../../../shared/browserApi')

const post = jest.mocked(postToApp)

describe('openConversation', () => {
  it('sends only the two people and returns the conversation to open', async () => {
    post.mockResolvedValue({ ok: true, data: { conversationId: 9 } })

    await expect(openConversation(1, 5)).resolves.toEqual({ ok: true, conversationId: 9 })
    expect(post).toHaveBeenCalledWith('/api/conversations', { userId: 1, recipientId: 5 })
  })

  it('passes the failure on', async () => {
    post.mockResolvedValue({ ok: false, failure: 'not-found' })

    await expect(openConversation(1, 5)).resolves.toEqual({ ok: false, failure: 'not-found' })
  })

  it.each([[null], [{}], [{ conversationId: '../9' }]])('refuses the answer %j', async (data) => {
    post.mockResolvedValue({ ok: true, data })

    await expect(openConversation(1, 5)).resolves.toEqual({ ok: false, failure: 'uncertain' })
  })
})
