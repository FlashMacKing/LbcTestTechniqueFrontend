import { act, render, screen, within } from '@testing-library/react'
import type { AppProps } from 'next/app'
import Router from 'next/router'
import App from '../pages/_app'

describe('App', () => {
  it('shows the logo, linked to the home page, above the page', () => {
    const props = { Component: () => <main>Contenu</main>, pageProps: {} } as unknown as AppProps

    render(<App {...props} />)

    const header = within(screen.getByRole('banner'))
    expect(header.getByRole('link', { name: 'leboncoin, accueil' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('main')).toHaveTextContent('Contenu')
  })

  it('announces a slow navigation on every page', () => {
    jest.useFakeTimers()
    const props = { Component: () => <main>Contenu</main>, pageProps: {} } as unknown as AppProps
    render(<App {...props} />)

    act(() => {
      Router.events.emit('routeChangeStart')
      jest.runAllTimers()
    })

    expect(screen.getByRole('status')).toHaveTextContent('Chargement en cours…')
    jest.useRealTimers()
  })
})
