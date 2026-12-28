/** @jest-environment node */
import { apiCreate, apiGet, usesSupabase } from '../api'

const originalFetch = global.fetch
const originalEnv = process.env
const fetchMock = jest.fn()

const setSettings = (settings: Record<string, string>) => {
  const { API_URL: _api, SUPABASE_URL: _url, SUPABASE_SECRET_KEY: _key, VERCEL: _vercel, ...others } = originalEnv
  process.env = { ...others, ...settings }
}
const supabase = { SUPABASE_URL: 'https://project.supabase.co', SUPABASE_SECRET_KEY: 'test-key' }

beforeEach(() => {
  global.fetch = fetchMock
})

afterEach(() => {
  global.fetch = originalFetch
  process.env = originalEnv
  fetchMock.mockReset()
})

describe('the choice between Supabase and the API of the exercise', () => {
  it.each<[string, Record<string, string>, string, boolean]>([
    ['no setting', {}, 'http://localhost:3005/users', false],
    ['empty settings', { SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' }, 'http://localhost:3005/users', false],
    ['API_URL on Vercel', { VERCEL: '1', API_URL: 'https://api.example.com' }, 'https://api.example.com/users', false],
    ['the Supabase settings', supabase, 'https://project.supabase.co/rest/v1/users', true],
    ['both', { ...supabase, API_URL: 'https://api.example.com' }, 'https://project.supabase.co/rest/v1/users', true],
  ])('with %s, calls the right address', async (_case, settings, expectedUrl, expectsSupabase) => {
    setSettings(settings)
    fetchMock.mockResolvedValue(Response.json([]))

    await apiGet('/users')

    expect(usesSupabase()).toBe(expectsSupabase)
    expect(fetchMock.mock.calls[0][0]).toBe(expectedUrl)
  })

  it.each(['https://project.supabase.co/', 'https://project.supabase.co/rest/v1', 'https://project.supabase.co/rest/v1/'])(
    'accepts the address written as %s',
    async (url) => {
      setSettings({ ...supabase, SUPABASE_URL: url })
      fetchMock.mockResolvedValue(Response.json([]))

      await apiGet('/users')

      expect(fetchMock.mock.calls[0][0]).toBe('https://project.supabase.co/rest/v1/users')
    },
  )

  it('sends the key to Supabase only', async () => {
    fetchMock.mockImplementation(async () => Response.json([]))

    setSettings(supabase)
    await apiGet('/users')
    setSettings({})
    await apiGet('/users')

    const [[, toSupabase], [, toExerciseApi]] = fetchMock.mock.calls
    expect(toSupabase.headers).toEqual({ apikey: 'test-key' })
    expect(toExerciseApi.headers).toEqual({})
  })

  it('asks Supabase to return the new row', async () => {
    setSettings(supabase)
    fetchMock.mockResolvedValue(Response.json({ id: 1000 }, { status: 201 }))

    await expect(apiCreate('/messages?select=id', {})).resolves.toBe(1000)
    expect(fetchMock.mock.calls[0][1].headers).toEqual({
      apikey: 'test-key',
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      Accept: 'application/vnd.pgrst.object+json',
    })
  })

  it.each<[string, Record<string, string>]>([
    ['the key is missing', { SUPABASE_URL: supabase.SUPABASE_URL }],
    ['the address is missing', { SUPABASE_SECRET_KEY: supabase.SUPABASE_SECRET_KEY }],
    ['nothing is set on Vercel', { VERCEL: '1' }],
  ])('says that settings are missing when %s, without a request', async (_case, settings) => {
    setSettings(settings)

    await expect(apiGet('/users')).rejects.toMatchObject({ kind: 'missing-settings' })
    await expect(apiCreate('/messages', {})).rejects.toMatchObject({ kind: 'missing-settings', isUncertainWrite: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
