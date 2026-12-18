import { describe, expect, it } from 'vitest'

import {
  LANGUAGE_OPTIONS,
  normalizeLanguage,
  resolveLanguageFromSearch,
} from '../src/locales/languages'
import { creationMessages } from '../src/locales/creation'
import i18n, { setLocale } from '../src/locales'

describe('new-api language handoff', () => {
  it('supports every current new-api interface language', () => {
    expect(LANGUAGE_OPTIONS.map(option => option.value)).toEqual([
      'zh-CN',
      'en-US',
      'fr-FR',
      'ru-RU',
      'ja-JP',
      'vi-VN',
      'zh-TW',
    ])

    expect(normalizeLanguage('zhCN')).toBe('zh-CN')
    expect(normalizeLanguage('zhTW')).toBe('zh-TW')
    expect(normalizeLanguage('en')).toBe('en-US')
    expect(normalizeLanguage('fr')).toBe('fr-FR')
    expect(normalizeLanguage('ru')).toBe('ru-RU')
    expect(normalizeLanguage('ja')).toBe('ja-JP')
    expect(normalizeLanguage('vi')).toBe('vi-VN')
  })

  it('reads the language sent to the embedded login route', () => {
    expect(resolveLanguageFromSearch('?code=one-time&lang=ja')).toBe('ja-JP')
    expect(resolveLanguageFromSearch('?language=zh-Hant')).toBe('zh-TW')
    expect(resolveLanguageFromSearch('?lang=unsupported')).toBeNull()
  })

  it('registers creation messages for every supported language', () => {
    const english = creationMessages['en-US']
    for (const { value } of LANGUAGE_OPTIONS) {
      expect(creationMessages[value].image.title).toBeTruthy()
      expect(creationMessages[value].form.promptRequired).toBeTruthy()
      expect(creationMessages[value].embed.entering).toBeTruthy()
      for (const section of Object.keys(english) as Array<keyof typeof english>)
        expect(Object.keys(creationMessages[value][section])).toEqual(Object.keys(english[section]))
    }
  })

  it('enables Composition API translations used by creation pages', () => {
    expect(i18n.mode).toBe('composition')

    setLocale('ja-JP')
    expect(i18n.global.locale.value).toBe('ja-JP')
    expect(i18n.global.t('creation.image.title')).toBe(creationMessages['ja-JP'].image.title)
  })
})
