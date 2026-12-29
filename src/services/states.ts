import { createContextState } from 'foxact/create-context-state'

export const [ThemeModeProvider, useThemeMode, useSetThemeMode] =
  createContextState<'light' | 'dark'>()
