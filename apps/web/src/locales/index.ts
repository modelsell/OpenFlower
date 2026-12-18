import type { App } from 'vue'
import { createI18n } from 'vue-i18n'
import enUS from './en-US'
import zhCN from './zh-CN'
import zhTW from './zh-TW'
import { creationMessages } from './creation'
import { useAppStoreWithOut } from '@/store/modules/app'
import type { Language } from '@/store/modules/app/helper'

const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: 'zh-CN',
  fallbackLocale: 'en-US',
  messages: {
    'en-US': { ...enUS, creation: creationMessages['en-US'] },
    'zh-CN': { ...zhCN, creation: creationMessages['zh-CN'] },
    'zh-TW': { ...zhTW, creation: creationMessages['zh-TW'] },
    'fr-FR': { creation: creationMessages['fr-FR'] },
    'ru-RU': { creation: creationMessages['ru-RU'] },
    'ja-JP': { creation: creationMessages['ja-JP'] },
    'vi-VN': { creation: creationMessages['vi-VN'] },
  },
})

export const t = i18n.global.t

export function setLocale(locale: Language) {
  i18n.global.locale.value = locale
}

export function setupI18n(app: App) {
  app.use(i18n)
  try {
    const appStore = useAppStoreWithOut()
    if (appStore?.language) {
      i18n.global.locale.value = appStore.language
    }
  } catch {}
}

export default i18n
