import getSystem from '@/utils/get-system'
const OS = getSystem()

// default theme setting
export const defaultTheme = {
  primary_color: '#B1430B',
  secondary_color: '#FEAD59',
  primary_text: '#3A2517',
  secondary_text: '#735744',
  info_color: '#B1430B',
  error_color: '#C0281F',
  warning_color: '#E08A00',
  success_color: '#0F7A52',
  background_color: '#FEF3E2',
  font_family: `-apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji"${
    OS === 'windows' ? ', twemoji mozilla' : ''
  }`,
}

// dark mode
export const defaultDarkTheme = {
  ...defaultTheme,
  primary_color: '#FFB76B',
  primary_text: '#FFF3E3',
  background_color: '#190F09',
  secondary_text: '#DCC6B0',
  info_color: '#FFB76B',
  error_color: '#FF8A7A',
  warning_color: '#FFC24D',
  success_color: '#6FD9AE',
}
