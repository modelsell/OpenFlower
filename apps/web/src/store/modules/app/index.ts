import { defineStore, createPinia } from 'pinia'
import type { AppState, Language, Theme } from './helper'
import { getLocalSetting, setLocalSetting } from './helper'
const store = createPinia()

export const useAppStore = defineStore('app-store', {
	state: (): AppState => getLocalSetting(),
	actions: {
		setSiderCollapsed(collapsed: boolean) {
			this.siderCollapsed = collapsed
			this.recordState()
		},

		setTheme(theme: Theme) {
			localStorage.setItem('theme', theme)
			this.theme = theme
			window.theme = theme
			this.recordState()
		},

		setLanguage(language: Language) {
			if (this.language !== language) {
				this.language = language
				this.recordState()
			}
		},

		recordState() {
			setLocalSetting(this.$state)
		},

		setEnv() {
			const isWeChat = /micromessenger/i.test(navigator.userAgent)

			const isMobile =
				/(iPhone|iPad|iPod|Android|webOS|BlackBerry|Windows Phone)/i.test(
					navigator.userAgent
				)

			if (isWeChat) this.env = 'wechat'
			else if (isMobile) this.env = 'mobile'
			else this.env = 'web'
		},
	},
	getters: {
		nowEnv: (state) => {
			return state.env
		},
	},
})

export function useAppStoreWithOut() {
	return useAppStore(store)
}
