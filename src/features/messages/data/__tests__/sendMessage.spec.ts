/** @jest-environment node */
import { postToApp } from '@/shared/browserApi'
import { sendMessage } from '../sendMessage'

jest.mock('../../../../shared/browserApi')

const post = jest.mocked(postToApp)
const message = { id: 12, isMine: true, body: 'Bonjour', dateTime: '2021-07-07T06:04:09.000Z', dayLabel: '7 juillet 2021', timeLabel: '08:04' }

describe('sendMessage', () => {
  it('sends only the text and returns the message to display', async () => {
    post.mockResolvedValue({ ok: true, data: { message: { ...message, authorId: 1 } } })

    await expect(sendMessage(7, 'Bonjour')).resolves.toEqual({ ok: true, message })
    expect(post).toHaveBeenCalledWith('/api/conversations/7/messages', { body: 'Bonjour' })
  })

  it('passes the failure on', async () => {
    post.mockResolvedValue({ ok: false, failure: 'unavailable' })

    await expect(sendMessage(7, 'Bonjour')).resolves.toEqual({ ok: false, failure: 'unavailable' })
  })

  it.each([[null], [{}], [{ message: null }], [{ message: { ...message, id: '12' } }], [{ message: { ...message, timeLabel: undefined } }]])(
    'is uncertain when the answer is %j',
    async (data) => {
      post.mockResolvedValue({ ok: true, data })

      await expect(sendMessage(7, 'Bonjour')).resolves.toEqual({ ok: false, failure: 'uncertain' })
    },
  )
})
