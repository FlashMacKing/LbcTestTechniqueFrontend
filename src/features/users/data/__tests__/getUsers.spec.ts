/** @jest-environment node */
import { getUsers } from '../getUsers'

const originalFetch = global.fetch
const fetchMock = jest.fn()

const camille = { id: 5, nickname: 'Camille' }

beforeEach(() => {
  global.fetch = fetchMock
})

afterEach(() => {
  global.fetch = originalFetch
  fetchMock.mockReset()
})

describe('getUsers', () => {
  it('drops the token', async () => {
    fetchMock.mockResolvedValue(Response.json([{ ...camille, token: 'secret' }]))

    await expect(getUsers()).resolves.toEqual({ users: [camille], rejectedCount: 0 })
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/users$/), expect.anything())
  })

  it.each([[null], [{ ...camille, id: '5' }], [{ id: 6 }], [{ id: 6, nickname: ' ' }]])(
    'drops and counts the malformed user %j',
    async (row) => {
      fetchMock.mockResolvedValue(Response.json([row, camille]))

      await expect(getUsers()).resolves.toEqual({ users: [camille], rejectedCount: 1 })
    },
  )
})
