/** @jest-environment node */
import { renderToStaticMarkup } from 'react-dom/server'
import { MessageForm } from '../MessageForm'

describe('MessageForm, before JavaScript runs', () => {
  it('cannot be submitted, says why, and never puts the text in the address', () => {
    const html = renderToStaticMarkup(<MessageForm participantName="Jeremie" onSend={jest.fn()} />)

    expect(html).toMatch(/<button type="submit"[^>]* disabled=""|<button[^>]* disabled=""[^>]* type="submit"/)
    expect(html).toMatch(/<noscript>.*Activez JavaScript pour envoyer un message\..*<\/noscript>/)
    expect(html).toContain('<textarea')
    expect(html).not.toMatch(/<textarea[^>]* name=/)
  })
})
