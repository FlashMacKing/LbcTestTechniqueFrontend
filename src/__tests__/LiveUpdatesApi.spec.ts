/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from 'next'
import { announceChange } from '@/shared/changeSignal'
import handler, { config } from '../pages/api/live-updates'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const conversations = [
  { id: 1, recipientId: 2, recipientNickname: 'Jeremie', senderId: 1, senderNickname: 'Thibaut', lastMessageTimestamp: 1625637849 },
]
const message = { id: 1, conversationId: 1, authorId: 2, timestamp: 1625637849, body: 'Bonjour' }
let messages = [message]
let isApiDown = false

const connect = (query: object = {}, request = {}) => {
  let close = () => {}
  const written: string[] = []
  const res = {
    on: (_event: string, listener: () => void) => (close = listener),
    setHeader: jest.fn(),
    status: jest.fn(),
    json: jest.fn(),
    writeHead: jest.fn(),
    write: (text: string) => written.push(text),
    end: jest.fn(),
  }
  res.status.mockReturnValue(res)
  const req = { method: 'GET', cookies: { user: '1:Thibaut' }, query: { userId: '1', locale: 'fr', ...query }, ...request }
  const done = handler(req as unknown as NextApiRequest, res as unknown as NextApiResponse)

  return {
    res,
    done,
    close: () => close(),
    getUpdates: () => written.filter((text) => text.startsWith('data: ')).map((text) => JSON.parse(text.slice(6))),
    getText: () => written.join(''),
  }
}

// Lets the pending answers of the API arrive, without moving the clock
const settle = () => jest.advanceTimersByTimeAsync(0)
const countReads = () => fetchMock.mock.calls.length

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  messages = [message]
  isApiDown = false
  global.fetch = fetchMock.mockImplementation(async (url: string) =>
    isApiDown ? new Response('', { status: 500 }) : Response.json(url.includes('/conversations/') ? conversations : messages),
  )
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
  jest.restoreAllMocks()
  jest.useRealTimers()
})

describe('GET /api/live-updates', () => {
  it('starts with what the page may have missed: the list and the open conversation', async () => {
    const { res, getUpdates, close, done } = connect({ conversationId: '1' })
    await settle()

    expect(res.writeHead).toHaveBeenCalledWith(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'private, no-store, no-transform',
    })
    expect(getUpdates()).toEqual([
      {
        conversations: [{ id: 1, participantName: 'Jeremie', dateTime: '2021-07-07T06:04:09.000Z', dateLabel: '7 juillet 2021' }],
        hasHiddenConversations: false,
        messages: [expect.objectContaining({ id: 1, isMine: false, body: 'Bonjour', timeLabel: '08:04' })],
        hasHiddenMessages: false,
      },
    ])
    close()
    await done
  })

  it('sends a new message at the next check, and nothing when nothing changes', async () => {
    const { getUpdates, close, done } = connect({ conversationId: '1' })
    await jest.advanceTimersByTimeAsync(6_000)
    expect(getUpdates()).toHaveLength(1)

    messages = [message, { ...message, id: 2, body: 'Toujours disponible ?' }]
    await jest.advanceTimersByTimeAsync(2_000)

    expect(getUpdates()).toHaveLength(2)
    expect(getUpdates()[1].messages.map(({ body }: { body: string }) => body)).toEqual(['Bonjour', 'Toujours disponible ?'])
    close()
    await done
  })

  it('sends it at once when it goes through this server, even during a check', async () => {
    const { getUpdates, close, done } = connect({ conversationId: '1' })
    await settle()

    messages = [message, { ...message, id: 2 }]
    announceChange([2, 1])
    messages = [...messages, { ...message, id: 3 }]
    announceChange([1])
    await settle()

    expect(getUpdates().at(-1).messages).toHaveLength(3)
    close()
    await done
  })

  it.each([['2'], ['abc'], [undefined]])('sends only the list for the conversation %j', async (conversationId) => {
    const { getUpdates, close, done } = connect({ conversationId })
    await settle()

    expect(Object.keys(getUpdates()[0])).toEqual(['conversations', 'hasHiddenConversations'])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    close()
    await done
  })

  it('stops reading as soon as the page is closed', async () => {
    const { close, done } = connect()
    await settle()
    close()
    await done
    const reads = countReads()

    await jest.advanceTimersByTimeAsync(10_000)
    expect(countReads()).toBe(reads)
  })

  it('ends before the host stops it, and lets the browser connect again quickly', async () => {
    const { res, getText, done } = connect()
    await jest.advanceTimersByTimeAsync((config.maxDuration - 5) * 1_000)

    expect(res.end).toHaveBeenCalledTimes(1)
    expect(getText()).toMatch(/^retry: 1000\n\n/)
    await done
  })

  it('stays open while the API fails, logs it once, then catches up', async () => {
    isApiDown = true
    const { getUpdates, close, done } = connect({ conversationId: '1' })
    await jest.advanceTimersByTimeAsync(6_000)
    expect(getUpdates()).toEqual([])
    expect(console.error).toHaveBeenCalledTimes(1)

    isApiDown = false
    await jest.advanceTimersByTimeAsync(2_000)
    expect(getUpdates()).toHaveLength(1)
    close()
    await done
  })

  it.each<[number, object, object]>([
    [401, { cookies: {} }, {}],
    [401, { cookies: { user: '2:Jeremie' } }, {}],
    [401, {}, { userId: undefined }],
    [405, { method: 'POST' }, {}],
  ])('answers %i to %j %j, without reading anything', async (status, request, query) => {
    const { res, done } = connect(query, request)
    await done

    expect(res.status).toHaveBeenCalledWith(status)
    expect(res.writeHead).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
