import type { AppProps } from 'next/app'
import localFont from 'next/font/local'
import type { ReactElement, ReactNode } from 'react'
import { UnsentMessagesProvider } from '@/features/messages/components/UnsentMessages'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { Header } from '@/shared/ui/Header'
import { NavigationProgress } from '@/shared/ui/NavigationProgress'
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

// Default way to get a logged user
export const loggedUserId = getLoggedUserId()

type AppPropsWithLayout = AppProps & {
  Component: AppProps['Component'] & {
    getLayout?: (page: ReactElement, pageProps: AppProps['pageProps']) => ReactNode
    // The page shows its own bar instead of the header on a phone
    hasOwnMobileHeader?: boolean
  }
}

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const page = <Component {...pageProps} />

  return (
    <div className={`${nunitoSans.variable} ${atkinson.variable} flex h-dvh flex-col font-sans readable:font-readable`}>
      <NavigationProgress />
      <Header isHiddenOnMobile={Component.hasOwnMobileHeader === true} />
      <UnsentMessagesProvider>
        {Component.getLayout ? Component.getLayout(page, pageProps) : page}
      </UnsentMessagesProvider>
    </div>
  )
}
