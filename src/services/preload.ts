import { getVergeConfig } from './cmds'
import {
  changeLanguage,
  getCachedClientLanguageMode,
  getCachedLanguage,
  resolveClientLanguage,
} from './i18n'

let vergeConfigCache: IVergeConfig | null | undefined

export const setPreloadConfig = (config: IVergeConfig | null) => {
  vergeConfigCache = config
}

export const getPreloadConfig = () => vergeConfigCache

export const resolveThemeMode = (
  vergeConfig?: IVergeConfig | null,
): 'light' | 'dark' => {
  const mode =
    vergeConfig?.theme_mode ??
    (window as { __VERGE_INITIAL_THEME_MODE?: unknown })
      .__VERGE_INITIAL_THEME_MODE
  if (mode === 'dark' || mode === 'light') return mode
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

const preloadConfig = async () => {
  try {
    setPreloadConfig(await getVergeConfig())
  } catch (error) {
    console.warn('[preload.ts] Failed to read client config:', error)
    setPreloadConfig(null)
  }
  return getPreloadConfig()
}

export const preloadAppData = async () => {
  const configPromise = preloadConfig()
  // A saved choice avoids waiting for the config before picking the language.
  const saved = getCachedClientLanguageMode() ?? getCachedLanguage()
  const [config] = await Promise.all([
    configPromise,
    changeLanguage(
      resolveClientLanguage(saved ?? (await configPromise)?.language),
    ),
  ])
  return { initialThemeMode: resolveThemeMode(config) }
}
