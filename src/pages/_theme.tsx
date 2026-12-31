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
  background_color: '#FDF3E4',
  font_family: `-apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji"${
    OS === 'windows' ? ', twemoji mozilla' : ''
  }`,
}

// dark mode
export const defaultDarkTheme = {
  ...defaultTheme,
  primary_color: '#FFB56C',
  primary_text: '#F7EEE4',
  background_color: '#13100E',
  secondary_text: '#B5A89C',
  info_color: '#FFB56C',
  error_color: '#FF8A7A',
  warning_color: '#FFC24D',
  success_color: '#6FD9AE',
}
