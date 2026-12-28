import type { AppProps } from 'next/app'
import localFont from 'next/font/local'
import { useState, type ReactElement, type ReactNode } from 'react'
import { UnsentMessagesProvider } from '@/features/messages/components/UnsentMessages'
import { LocaleProvider } from '@/shared/i18n/LocaleContext'
import { toLocale } from '@/shared/i18n/locales'
import type { AppPageProps } from '@/shared/pageProps'
import { Header } from '@/shared/ui/Header'
import { NavigationProgress } from '@/shared/ui/NavigationProgress'
import { useLiveProps } from '@/shared/useLiveProps'
import '@/styles/globals.css'

// Served by the app itself: no request to another site
const nunitoSans = localFont({ src: '../assets/fonts/nunito-sans.woff2', variable: '--font-nunito-sans', weight: '200 1000' })
const atkinson = localFont({
  src: '../assets/fonts/atkinson-hyperlegible-next.woff2',
  variable: '--font-atkinson',
  weight: '200 800',
  // Only for those who choose it in the comfort menu
  preload: false,
})

type AppPropsWithLayout = AppProps<AppPageProps> & {
  Component: AppProps['Component'] & {
    getLayout?: (page: ReactElement, pageProps: AppPageProps) => ReactNode
    // The page shows its own bar instead of the header on a phone
    hasOwnMobileHeader?: boolean
  }
}

export default function App({ Component, pageProps: loadedProps, router }: AppPropsWithLayout) {
  const pageProps = useLiveProps(loadedProps)
  const [userId, setUserId] = useState(pageProps.user?.id)

  // Someone else was chosen in another tab. The pages without a user, such as the welcome page, change nothing
  if (pageProps.user && pageProps.user.id !== userId) {
    setUserId(pageProps.user.id)
  }

  const page = <Component {...pageProps} />
  // An error page can have the address of a page that does not exist: change the language of the home page instead.
  // The server never receives what follows #
  const path = router.pathname === '/404' || router.pathname === '/_error' ? '/' : router.asPath.split('#')[0]

  return (
    <LocaleProvider value={toLocale(router.locale)}>
      <div className={`${nunitoSans.variable} ${atkinson.variable} flex h-dvh flex-col font-sans readable:font-readable`}>
        <NavigationProgress />
        <Header
          isHiddenOnMobile={Component.hasOwnMobileHeader === true}
          path={path}
          userName={pageProps.user?.nickname}
        />
        {/* The key leaves nothing of one person on the screen of another */}
        <UnsentMessagesProvider key={userId}>
          {Component.getLayout ? Component.getLayout(page, pageProps) : page}
        </UnsentMessagesProvider>
      </div>
    </LocaleProvider>
  )
}
