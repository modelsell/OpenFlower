import { defineStore, storeToRefs } from 'pinia'
import type { GlobalThemeOverrides } from 'naive-ui'
import { language } from '@/common/language'
import { BRAND_THEME_DEFAULTS } from '@/theme/brand'
export interface WishAppStoreType {
	globalMenus: Tp.MenuItem[]
	todayIsSign: boolean
	globalThemeConfig: themeConfig
	baseThemConfig: themeConfig
	globalLanguage: string

	globalError: string
}
type themeConfig = Partial<GlobalThemeOverrides['common']> & {
	// 气泡背景色
	bubbleLightColor: string
	bubbleDarkColor: string

	primaryColor: string // 站点主色调
	primaryDarkColor: string // 站点主色调(暗黑模式)
	primarySecondColor: string // 站点主次色调
	primaryHoverColor: string // 站点主色调Hover
	primaryPressedColor: string // 站点主色调Pressed
	primarySupplColor: string // 站点主色调Suppl
	globalBoxRadius: string // 全局盒子圆角
	globalCustomCss: string // 全局自定义css
}
type themeConfigKey = keyof themeConfig
const useWishAppStore = defineStore('WishAppStore', {
	state(): WishAppStoreType {
		return {
			globalMenus: [],
			todayIsSign: false,
			// 全局主题配置
			globalThemeConfig: {
				// 气泡背景色
				bubbleLightColor: '#F5F5F5',
				bubbleDarkColor: '#333333',

				...BRAND_THEME_DEFAULTS,
				globalBoxRadius: '8px',
				globalCustomCss: '',
			},
			baseThemConfig: {
				bubbleLightColor: '#F5F5F5',
				bubbleDarkColor: '#333333',

				...BRAND_THEME_DEFAULTS,
				globalBoxRadius: '8px',
				globalCustomCss: '',
			},

			globalLanguage: '',
			globalError: '',
		}
	},
	getters: {
		defaultThemeConfig() {
			const o: Partial<themeConfig> = {}
			const keys: themeConfigKey[] = Object.keys(
				this.globalThemeConfig
			) as themeConfigKey[]
			keys.forEach((key: themeConfigKey) => {
				const value = this.globalThemeConfig[key]
				const baseValue = this.baseThemConfig[key]
				let data = value || baseValue
				if (key == 'globalBoxRadius') {
					if (!data?.includes('px')) data = data + 'px'
				}
				o[key] = data as any
			})
			return o
		},
		globalZhLanguage(state) {
			const title = language.find(
				(item) => item.value == state.globalLanguage
			)?.title
			return title
		},
	},
	actions: {
		addStyle(customeCss?: string) {
			const styleId = 'globalCustomCss'
			const mainStyle = document.createElement('style')
			mainStyle.setAttribute('id', styleId)
			const {
				primaryColor,
				globalBoxRadius,
				primarySecondColor,
				primaryDarkColor,
			} = this.defaultThemeConfig
			mainStyle.innerHTML = `
:root{
	--primaryColor: ${primaryColor};
	--primarySecondColor: ${primarySecondColor};
	--darkPrimaryColor: ${primaryDarkColor};
	--borderRadius: ${globalBoxRadius};
	--tertiaryColor: ${primarySecondColor};
	--buttonTeritaryColor: ${primarySecondColor};
}

${customeCss}
`
			// 删除旧的
			const oldStyle = document.getElementById(styleId)
			if (oldStyle) {
				document.head.removeChild(oldStyle)
			}
			document.head.appendChild(mainStyle)
		},
	},
})

export function useAppStore() {
	return useWishAppStore()
}

export function useToRefsAppStore() {
	return storeToRefs(useWishAppStore())
}
