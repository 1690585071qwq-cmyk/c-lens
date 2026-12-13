import { createContext, useContext } from 'react'
import type { Locale } from '../types/diagnostic'

export const LocaleContext = createContext<Locale>('en')

export function useLocale() {
  return useContext(LocaleContext)
}

export function parseLocale(search: string): Locale {
  return new URLSearchParams(search).get('lang') === 'zh' ? 'zh' : 'en'
}

export function localeUrl(href: string, locale: Locale) {
  const url = new URL(href)
  if (locale === 'zh') url.searchParams.set('lang', locale)
  else url.searchParams.delete('lang')
  return url.href
}

export const tagline = {
  en: 'What does a correct answer hide?',
  zh: '答对了，就真的懂了吗？',
}
