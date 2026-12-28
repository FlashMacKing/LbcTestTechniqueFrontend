import { useEffect, useState } from 'react'
import type { AppPageProps } from './pageProps'

const RETRY_DELAY_MS = 30_000

const parseUpdate = (data: string): object => {
  const update: unknown = JSON.parse(data)

  return typeof update === 'object' && update !== null ? update : {}
}

// Returns the props of the page, with what has changed since the page was loaded. Each update holds the complete list
// and the complete conversation: nothing is lost when the connection stops for a while
export const useLiveProps = <Props extends AppPageProps>(pageProps: Props): Props => {
  const [live, setLive] = useState<{ pageProps: Props; update: object } | null>(null)
  const { liveUpdatesPath } = pageProps

  useEffect(() => {
    if (!liveUpdatesPath) {
      return
    }

    let source: EventSource | undefined
    let timer: ReturnType<typeof setTimeout> | undefined

    const close = () => {
      clearTimeout(timer)
      source?.close()
    }

    const open = () => {
      const newSource = new EventSource(liveUpdatesPath)

      source = newSource
      newSource.onmessage = ({ data }) =>
        setLive((current) => ({
          pageProps,
          // What the last update does not mention stays as it was
          update: { ...(current?.pageProps === pageProps && current.update), ...parseUpdate(data) },
        }))
      newSource.onerror = () => {
        // The browser connects again by itself, except after an answer that is an error
        if (newSource.readyState === EventSource.CLOSED) {
          timer = setTimeout(open, RETRY_DELAY_MS)
        }
      }
    }

    // A page that nobody sees asks nothing of the server. It catches up when it is displayed again
    const handleVisibility = () => {
      close()

      if (!document.hidden) {
        open()
      }
    }

    handleVisibility()
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      close()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [pageProps, liveUpdatesPath])

  // After a navigation, the update of the previous page is out of date
  return live?.pageProps === pageProps ? { ...pageProps, ...live.update } : pageProps
}
