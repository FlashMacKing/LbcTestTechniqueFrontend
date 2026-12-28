import { act, renderHook } from '@testing-library/react'
import { useLiveProps } from '../useLiveProps'

class FakeEventSource {
  static CLOSED = 2
  static all: FakeEventSource[] = []
  readyState = 1
  onmessage: (event: { data: string }) => void = () => {}
  onerror: () => void = () => {}

  constructor(public url: string) {
    FakeEventSource.all.push(this)
  }

  close() {
    this.readyState = FakeEventSource.CLOSED
  }
}

const getOpen = () => FakeEventSource.all.filter(({ readyState }) => readyState !== FakeEventSource.CLOSED)
const receive = (update: unknown) => act(() => getOpen()[0].onmessage({ data: JSON.stringify(update) }))

const setHidden = (isHidden: boolean) => {
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(isHidden)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

const loaded = { liveUpdatesPath: '/api/live-updates?userId=1', messages: ['Bonjour'], status: 'success' }

beforeEach(() => {
  jest.useFakeTimers()
  FakeEventSource.all = []
  Object.defineProperty(global, 'EventSource', { value: FakeEventSource, configurable: true })
})

afterEach(() => {
  jest.restoreAllMocks()
  jest.useRealTimers()
  Reflect.deleteProperty(global, 'EventSource')
})

describe('useLiveProps', () => {
  it('replaces the props that changed and keeps the others', () => {
    const { result, unmount } = renderHook(() => useLiveProps(loaded))
    expect(result.current).toBe(loaded)
    expect(getOpen().map(({ url }) => url)).toEqual([loaded.liveUpdatesPath])

    receive({ messages: ['Bonjour', 'Toujours disponible ?'] })
    expect(result.current).toEqual({ ...loaded, messages: ['Bonjour', 'Toujours disponible ?'] })

    // An update that does not mention the messages does not remove them
    receive({ status: 'other' })
    receive(null)
    expect(result.current).toEqual({ ...loaded, status: 'other', messages: ['Bonjour', 'Toujours disponible ?'] })

    unmount()
    expect(getOpen()).toEqual([])
  })

  it('forgets the updates of the previous page', () => {
    const { result, rerender } = renderHook((props) => useLiveProps(props), { initialProps: loaded })
    receive({ messages: ['Bonjour', 'Suite'] })

    const next = { ...loaded, liveUpdatesPath: '/api/live-updates?userId=1&conversationId=2', messages: ['Autre'] }
    rerender(next)

    expect(result.current).toBe(next)
    expect(getOpen().map(({ url }) => url)).toEqual([next.liveUpdatesPath])
  })

  it('does not connect on the pages without updates', () => {
    renderHook(() => useLiveProps({}))

    expect(FakeEventSource.all).toEqual([])
  })

  it('disconnects while the page is hidden', () => {
    renderHook(() => useLiveProps(loaded))
    setHidden(true)
    expect(getOpen()).toEqual([])

    setHidden(false)
    expect(getOpen()).toHaveLength(1)
  })

  it('tries again later when the server refuses, but leaves the short cuts to the browser', () => {
    renderHook(() => useLiveProps(loaded))
    const [source] = FakeEventSource.all

    act(() => source.onerror())
    act(() => void jest.advanceTimersByTime(60_000))
    expect(FakeEventSource.all).toHaveLength(1)

    source.close()
    act(() => source.onerror())
    expect(getOpen()).toEqual([])
    act(() => void jest.advanceTimersByTime(30_000))
    expect(getOpen()).toHaveLength(1)
  })
})
