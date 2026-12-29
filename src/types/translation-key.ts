// Every dotted key in the English copy, so a typo in t('...') fails to compile.
type Keys<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : Keys<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type TranslationKey = Keys<typeof import('@/locales/en.json')>
