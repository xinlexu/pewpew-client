import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from '@/locales/en.json'
import zh from '@/locales/zh.json'

export type Language = 'zh' | 'en'
export type ClientLanguageMode = 'system' | 'zh-CN' | 'en-US'

const LANGUAGE_STORAGE_KEY = 'verge-language'
const CLIENT_LANGUAGE_MODE_STORAGE_KEY = 'pewpew-language-mode'

const readStorage = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const writeStorage = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch (error) {
    console.warn('[i18n] Failed to save the language:', error)
  }
}

const resolveSystemClientLanguage = (): Language =>
  [navigator.language, ...(navigator.languages ?? [])].some((language) =>
    language?.toLowerCase().startsWith('zh'),
  )
    ? 'zh'
    : 'en'

export const resolveClientLanguage = (language?: string | null): Language => {
  if (!language || language === 'system') return resolveSystemClientLanguage()
  return language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export const getCachedClientLanguageMode = ():
  | ClientLanguageMode
  | undefined => {
  const mode = readStorage(CLIENT_LANGUAGE_MODE_STORAGE_KEY)
  return mode === 'system' || mode === 'zh-CN' || mode === 'en-US'
    ? mode
    : undefined
}

export const getCachedLanguage = () => readStorage(LANGUAGE_STORAGE_KEY)

const cacheLanguage = (language: Language) =>
  writeStorage(LANGUAGE_STORAGE_KEY, language)

void i18n.use(initReactI18next).init({
  resources: { zh: { translation: zh }, en: { translation: en } },
  lng: 'zh',
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
})

export const changeLanguage = async (language: Language) => {
  await i18n.changeLanguage(language)
  cacheLanguage(language)
  // The webview picks CJK glyphs and fonts by <html lang>.
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : language
}

export const changeClientLanguageMode = async (mode: ClientLanguageMode) => {
  writeStorage(CLIENT_LANGUAGE_MODE_STORAGE_KEY, mode)
  const language = resolveClientLanguage(mode)
  await changeLanguage(language)
  return language
}
