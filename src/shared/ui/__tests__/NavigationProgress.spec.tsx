import { act, render, screen } from '@testing-library/react'
import Router from 'next/router'
import { NavigationProgress } from '../NavigationProgress'

const emit = (event: 'routeChangeStart' | 'routeChangeComplete' | 'routeChangeError') =>
  act(() => Router.events.emit(event))

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms))

const message = 'Chargement en cours…'

describe('NavigationProgress', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  it('stays silent when the page opens quickly', () => {
    render(<NavigationProgress />)

    emit('routeChangeStart')
    wait(199)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    emit('routeChangeComplete')
    wait(1000)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it.each(['routeChangeComplete', 'routeChangeError'] as const)(
    'announces a slow navigation until %s',
    (endEvent) => {
      render(<NavigationProgress />)

      emit('routeChangeStart')
      wait(200)
      expect(screen.getByRole('status')).toHaveTextContent(message)

      emit(endEvent)
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
    },
  )

  it('follows the latest navigation when the previous one is cancelled', () => {
    render(<NavigationProgress />)

    emit('routeChangeStart')
    wait(150)
    emit('routeChangeError')
    emit('routeChangeStart')
    wait(150)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    wait(50)
    expect(screen.getByRole('status')).toHaveTextContent(message)
  })

  it('counts the delay from the latest start', () => {
    render(<NavigationProgress />)

    emit('routeChangeStart')
    wait(150)
    emit('routeChangeStart')
    wait(150)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    wait(50)
    expect(screen.getByRole('status')).toHaveTextContent(message)
  })

  it('leaves no timer or listener behind', () => {
    const on = jest.spyOn(Router.events, 'on')
    const off = jest.spyOn(Router.events, 'off')
    const { unmount } = render(<NavigationProgress />)
    emit('routeChangeStart')

    unmount()
    expect(jest.getTimerCount()).toBe(0)

    expect(on.mock.calls.map(([event]) => event).sort()).toEqual([
      'routeChangeComplete',
      'routeChangeError',
      'routeChangeStart',
    ])
    expect(off.mock.calls).toEqual(expect.arrayContaining(on.mock.calls))
  })
})
