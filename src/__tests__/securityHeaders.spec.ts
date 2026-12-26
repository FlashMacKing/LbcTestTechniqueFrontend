/** @jest-environment node */
import nextConfig from '../../next.config'

const getHeaders = async (nodeEnv: string) => {
  const replaced = jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: nodeEnv } as NodeJS.ProcessEnv)
  const rules = (await nextConfig.headers?.()) ?? []
  replaced.restore()

  return { rules, values: Object.fromEntries(rules.flatMap(({ headers }) => headers).map(({ key, value }) => [key, value])) }
}

describe('security headers', () => {
  it('protect every address in production', async () => {
    const { rules, values } = await getHeaders('production')

    expect(rules).toHaveLength(1)
    expect(rules[0]).toMatchObject({ source: '/:path*', locale: false })
    expect(values['Content-Security-Policy'].split('; ')).toEqual(
      expect.arrayContaining([
        "default-src 'self'",
        "script-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ]),
    )
    expect(values).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
    expect(nextConfig.poweredByHeader).toBe(false)
  })

  it('allow eval in development only', async () => {
    const development = await getHeaders('development')
    const production = await getHeaders('production')

    expect(development.values['Content-Security-Policy']).toContain("script-src 'self' 'unsafe-eval'")
    expect(production.values['Content-Security-Policy']).not.toContain('unsafe-eval')
  })
})
