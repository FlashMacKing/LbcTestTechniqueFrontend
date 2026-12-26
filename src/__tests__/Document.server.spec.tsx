/** @jest-environment node */
import ComfortDocument from '../pages/_document'

type Context = Parameters<typeof ComfortDocument.getInitialProps>[0]

const load = (req?: object) =>
  ComfortDocument.getInitialProps({ req, defaultGetInitialProps: async () => ({ html: '' }) } as unknown as Context)

describe('ComfortDocument', () => {
  it('applies the choices of the visitor from the first display', async () => {
    const props = await load({ headers: { cookie: 'comfort=x-large.readable' } })

    expect(props.comfort).toMatchObject({ textSize: 'x-large', hasReadableFont: true, hasMoreSpace: false })
  })

  it('works for the pages built in advance, which have no request', async () => {
    expect((await load()).comfort.textSize).toBe('normal')
  })
})
