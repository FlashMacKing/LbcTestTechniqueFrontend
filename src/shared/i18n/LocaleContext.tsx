import { createContext, useContext } from 'react'
import type { Translations } from './fr'
import { defaultLocale, type Locale } from './locales'
import { translations } from './translations'

const LocaleContext = createContext<Locale>(defaultLocale)

// Filled in _app.tsx with the language of the address
export const LocaleProvider = LocaleContext.Provider

export const useLocale = (): Locale => useContext(LocaleContext)

export const useTranslations = (): Translations => translations[useLocale()]
