import { en } from './en'
import { fr, type Translations } from './fr'
import type { Locale } from './locales'

export const translations: Record<Locale, Translations> = { fr, en }
