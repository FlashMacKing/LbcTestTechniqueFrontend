import type { AppProps } from 'next/app'
import { getLoggedUserId } from '@/features/users/domain/getLoggedUserId'
import { Header } from '@/shared/ui/Header'
import { NavigationProgress } from '@/shared/ui/NavigationProgress'
import '@/styles/globals.css'

// Default way to get a logged user
export const loggedUserId = getLoggedUserId()

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className="flex h-dvh flex-col">
      <NavigationProgress />
      <Header />
      <Component {...pageProps} />
    </div>
  )
}
