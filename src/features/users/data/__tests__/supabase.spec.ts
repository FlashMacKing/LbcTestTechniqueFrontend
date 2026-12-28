/** @jest-environment node */
import { getUsers } from '../getUsers'

const originalFetch = global.fetch
const originalEnv = process.env
const fetchMock = jest.fn()

beforeEach(() => {
  global.fetch = fetchMock
  process.env = { ...originalEnv, SUPABASE_URL: 'https://project.supabase.co', SUPABASE_SECRET_KEY: 'test-key' }
})

afterEach(() => {
  global.fetch = originalFetch
  process.env = originalEnv
  fetchMock.mockReset()
})

describe('users in Supabase', () => {
  it('asks only for the public fields', async () => {
    fetchMock.mockResolvedValue(Response.json([{ id: 5, nickname: 'Camille' }]))

    await expect(getUsers()).resolves.toEqual({ users: [{ id: 5, nickname: 'Camille' }], rejectedCount: 0 })
    expect(fetchMock.mock.calls[0][0]).toBe('https://project.supabase.co/rest/v1/users?select=id,nickname&order=id')
  })
})
