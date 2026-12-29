import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  changeClientLanguageMode,
  changeLanguage,
  type ClientLanguageMode,
  type Language,
} from '@/services/i18n'

import { useVerge } from './use-verge'

export const useI18n = () => {
  const { i18n } = useTranslation()
  const { patchVerge } = useVerge()
  const [isLoading, setIsLoading] = useState(false)

  const switchLanguage = useCallback(
    async (language: Language) => {
      if (i18n.language === language) return
      setIsLoading(true)
      try {
        await changeLanguage(language)
        await patchVerge({ language })
      } catch (error) {
        console.error('Failed to change language:', error)
      } finally {
        setIsLoading(false)
      }
    },
    [i18n, patchVerge],
  )

  const switchClientLanguageMode = useCallback(
    async (mode: ClientLanguageMode) => {
      setIsLoading(true)
      try {
        const language = await changeClientLanguageMode(mode)
        await patchVerge({ language })
        return language
      } catch (error) {
        console.error('Failed to change client language:', error)
        throw error
      } finally {
        setIsLoading(false)
      }
    },
    [patchVerge],
  )

  return { switchLanguage, switchClientLanguageMode, isLoading }
}
