import { ss } from '@/utils/storage'
import { normalizeLanguage } from '@/locales/languages'
import type { Language } from '@/locales/languages'

function detectEnvironment() {
	if (/micromessenger/i.test(navigator.userAgent)) return 'wechat'
	if (
		/(Android|webOS|iPhone|iPad|iPod|BlackBerry|Windows Phone)/i.test(
			navigator.userAgent
		)
	)
		return 'mobile'
	return 'web'
}

const LOCAL_NAME = 'appSetting'

export type Theme = 'light' | 'dark' | 'auto'

export type { Language } from '@/locales/languages'

export type Env = 'wechat' | 'web' | 'mobile'

export interface AppState {
	siderCollapsed: boolean
	theme: Theme
	language: Language
	env: Env
}

export function defaultSetting(): AppState {
	return {
		siderCollapsed: false,
		theme: 'dark',
		language: 'zh-CN',
		env: detectEnvironment(),
	}
}

export function getLocalSetting(): AppState {
	const localSetting: AppState | undefined = ss.get(LOCAL_NAME)
	const setting: AppState = { ...defaultSetting(), ...localSetting, theme: 'dark' }
	setting.language = normalizeLanguage(setting.language) || 'zh-CN'
	return setting
}

export function setLocalSetting(setting: AppState): void {
	ss.set(LOCAL_NAME, setting)
}
