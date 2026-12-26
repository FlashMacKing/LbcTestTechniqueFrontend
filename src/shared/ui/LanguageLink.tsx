import Link from 'next/link'
import Router from 'next/router'
import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from '../i18n/LocaleContext'
import { removeLocale, toLocaleCookie, type Locale } from '../i18n/locales'

interface LanguageLinkProps {
  // The current page, without its language
  path: string
}

// Each language has its own name: it is for those who do not read the other one
const otherLanguages: Record<Locale, { locale: Locale; name: string }> = {
  fr: { locale: 'en', name: 'English' },
  en: { locale: 'fr', name: 'Français' },
}

// Opens the same page in the other language. The page stays mounted: a message being written is kept
export function LanguageLink({ path }: LanguageLinkProps) {
  const locale = useLocale()
  const t = useTranslations()
  const [chosenLocale, setChosenLocale] = useState<Locale | null>(null)
  const other = otherLanguages[locale]

  // The pages visited before a change keep their old language in the history of the browser
  useEffect(() => {
    Router.ready(() =>
      Router.beforePopState(({ as, options }) => {
        const currentLocale = Router.locale

        if (!currentLocale || options.locale === currentLocale) {
          return true
        }

        void Router.replace(removeLocale(as), undefined, { locale: currentLocale, scroll: false })

        return false
      }),
    )
  }, [])

  const handleClick = () => {
    document.cookie = toLocaleCookie(other.locale)
    setChosenLocale(other.locale)
  }

  return (
    <>
      <Link
        href={path}
        locale={other.locale}
        hrefLang={other.locale}
        lang={other.locale}
        replace
        scroll={false}
        onClick={handleClick}
        className="inline-flex min-h-12 items-center rounded-lg px-2 text-sm font-bold underline-offset-4 hover:underline"
      >
        {other.name}
      </Link>
      <p role="status" className="sr-only">
        {chosenLocale === locale && t.language.changed}
      </p>
    </>
  )
}
