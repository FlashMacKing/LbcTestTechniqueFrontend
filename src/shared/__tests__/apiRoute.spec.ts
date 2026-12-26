/** @jest-environment node */
import type { NextApiRequest, NextApiResponse } from 'next'
import { ApiError } from '../api'
import { acceptJsonPost, sendWriteError } from '../apiRoute'

const json = { 'content-type': 'application/json' }
const sameOrigin = { ...json, 'sec-fetch-site': 'same-origin' }

const createResponse = () => {
  const res = { setHeader: jest.fn(), status: jest.fn(), json: jest.fn() }
  res.status.mockReturnValue(res)

  return res
}

const accept = (request: { method?: string; headers?: Record<string, string>; body?: unknown }) => {
  const res = createResponse()
  const req = { method: 'POST', headers: sameOrigin, body: { a: 1 }, ...request }
  const body = acceptJsonPost(req as unknown as NextApiRequest, res as unknown as NextApiResponse)

  return { body, res }
}

afterEach(() => jest.restoreAllMocks())

describe('acceptJsonPost', () => {
  it.each<[string, Record<string, string>]>([
    ['the browser says that it comes from the app', sameOrigin],
    ['the origin is the app, in an older browser', { ...json, origin: 'http://app.test:3000', host: 'app.test:3000' }],
    ['the content type has a charset', { ...sameOrigin, 'content-type': 'Application/JSON; charset=utf-8' }],
  ])('accepts a request when %s', (_case, headers) => {
    const { body, res } = accept({ headers })

    expect(body).toEqual({ a: 1 })
    expect(res.status).not.toHaveBeenCalled()
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store')
  })

  it.each(['GET', 'PUT', 'DELETE'])('answers 405 to %s', (method) => {
    const { body, res } = accept({ method })

    expect(body).toBeNull()
    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.setHeader).toHaveBeenCalledWith('Allow', 'POST')
  })

  it.each<[string, Record<string, string>]>([
    ['another site', { ...json, 'sec-fetch-site': 'cross-site' }],
    ['another subdomain', { ...json, 'sec-fetch-site': 'same-site' }],
    ['another site that also sends a matching origin', { ...json, 'sec-fetch-site': 'cross-site', origin: 'http://a.test', host: 'a.test' }],
    ['another origin, in an older browser', { ...json, origin: 'http://evil.test', host: 'app.test' }],
    ['an opaque origin', { ...json, origin: 'null', host: 'app.test' }],
    ['an unknown origin', { ...json, host: 'app.test' }],
  ])('answers 403 to %s', (_case, headers) => {
    const { body, res } = accept({ headers })

    expect(body).toBeNull()
    expect(res.status).toHaveBeenCalledWith(403)
  })

  it.each(['text/plain', 'application/x-www-form-urlencoded', ''])('answers 415 to the content type "%s"', (type) => {
    const { body, res } = accept({ headers: { ...sameOrigin, 'content-type': type } })

    expect(body).toBeNull()
    expect(res.status).toHaveBeenCalledWith(415)
  })

  it.each([[null], ['text'], [12], [[{ a: 1 }]]])('answers 400 to the body %j', (received) => {
    const { body, res } = accept({ body: received })

    expect(body).toBeNull()
    expect(res.status).toHaveBeenCalledWith(400)
  })
})

describe('sendWriteError', () => {
  it.each([
    [504, 'may be saved', new ApiError('timeout', undefined, true)],
    [503, 'is not saved', new ApiError('unreachable')],
  ])('answers %i when the write %s', (status, _case, error) => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {})
    const res = createResponse()

    sendWriteError(res as unknown as NextApiResponse, 'Not sent:', error)

    expect(res.status).toHaveBeenCalledWith(status)
    expect(log).toHaveBeenCalledWith('Not sent:', { kind: error.kind, status: undefined })
  })
})
