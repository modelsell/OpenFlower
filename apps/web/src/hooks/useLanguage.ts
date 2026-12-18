import { computed } from 'vue'
import {
  dateEnUS,
  dateFrFR,
  dateJaJP,
  dateRuRU,
  dateViVN,
  dateZhCN,
  dateZhTW,
  enUS,
  frFR,
  jaJP,
  ruRU,
  viVN,
  zhCN,
  zhTW,
} from 'naive-ui'
import { useAppStore } from '@/store'
import { setLocale } from '@/locales'

export function useLanguage() {
  const appStore = useAppStore()

  const language = computed(() => {
    setLocale(appStore.language)
    document.documentElement.lang = appStore.language
    switch (appStore.language) {
      case 'en-US':
        return enUS
      case 'zh-CN':
        return zhCN
      case 'zh-TW':
        return zhTW
      case 'fr-FR':
        return frFR
      case 'ru-RU':
        return ruRU
      case 'ja-JP':
        return jaJP
      case 'vi-VN':
        return viVN
      default:
        return enUS
    }
  })

  const dateLocale = computed(() => {
    switch (appStore.language) {
      case 'zh-CN':
        return dateZhCN
      case 'zh-TW':
        return dateZhTW
      case 'fr-FR':
        return dateFrFR
      case 'ru-RU':
        return dateRuRU
      case 'ja-JP':
        return dateJaJP
      case 'vi-VN':
        return dateViVN
      default:
        return dateEnUS
    }
  })

  return { dateLocale, language }
}
