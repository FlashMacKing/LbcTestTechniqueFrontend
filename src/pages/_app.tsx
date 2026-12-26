import type { AppProps } from 'next/app'
import type { ReactElement, ReactNode } from 'react'
import { UnsentMessagesProvider } from '@/features/messages/components/UnsentMessages'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { Header } from '@/shared/ui/Header'
import { NavigationProgress } from '@/shared/ui/NavigationProgress'
import '@/styles/globals.css'

// Default way to get a logged user
export const loggedUserId = getLoggedUserId()

type AppPropsWithLayout = AppProps & {
  Component: AppProps['Component'] & {
    getLayout?: (page: ReactElement, pageProps: AppProps['pageProps']) => ReactNode
  }
}

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const page = <Component {...pageProps} />

  return (
    <div className="flex h-dvh flex-col">
      <NavigationProgress />
      <Header />
      <UnsentMessagesProvider>
        {Component.getLayout ? Component.getLayout(page, pageProps) : page}
      </UnsentMessagesProvider>
    </div>
  )
}
