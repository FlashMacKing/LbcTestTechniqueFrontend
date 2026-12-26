import Router from 'next/router'
import { useEffect, useState } from 'react'
import { useTranslations } from '../i18n/LocaleContext'

const DELAY_MS = 200

export function NavigationProgress() {
  const t = useTranslations()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined

    const start = () => {
      clearTimeout(timer)
      timer = setTimeout(() => setIsVisible(true), DELAY_MS)
    }

    const stop = () => {
      clearTimeout(timer)
      setIsVisible(false)
    }

    Router.events.on('routeChangeStart', start)
    Router.events.on('routeChangeComplete', stop)
    Router.events.on('routeChangeError', stop)

    return () => {
      clearTimeout(timer)
      Router.events.off('routeChangeStart', start)
      Router.events.off('routeChangeComplete', stop)
      Router.events.off('routeChangeError', stop)
    }
  }, [])

  return (
    <>
      {isVisible && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-10 animate-pulse border-t-4 border-brand motion-reduce:animate-none"
        />
      )}
      <p role="status" className="sr-only">
        {isVisible && t.common.loading}
      </p>
    </>
  )
}
