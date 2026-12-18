import type { GlobalThemeOverrides } from 'naive-ui'
import { computed, watch } from 'vue'
import { darkTheme, useOsTheme } from 'naive-ui'
import { useAppStore } from '@/store'
import { useToRefsAppStore } from '@/store/wishAppStore'
import { BRAND_THEME } from '@/theme/brand'

export function useTheme() {
	const appStore = useAppStore()

	const OsTheme = useOsTheme()

	const isDark = computed(() => {
		if (appStore.theme === 'auto') return OsTheme.value === 'dark'
		else return appStore.theme === 'dark'
	})

	const theme = computed(() => {
		return isDark.value ? darkTheme : undefined
	})

	const { defaultThemeConfig } = useToRefsAppStore()

	const themeOverrides = computed<GlobalThemeOverrides>(() => {
		const {
			primaryColor,
			primaryDarkColor,
			primaryHoverColor,
			primaryPressedColor,
			globalBoxRadius,
		} = defaultThemeConfig.value
		return {
			common: {
				borderRadius: globalBoxRadius,

				// 颜色
				primaryColor: isDark.value ? primaryDarkColor : primaryColor,
				primaryColorHover: primaryHoverColor,
				primaryColorPressed: primaryPressedColor,
				primaryColorSuppl: primaryColor,
				textColorBase: isDark.value ? BRAND_THEME.text : BRAND_THEME.onPrimary,
				bodyColor: isDark.value ? BRAND_THEME.background : '#ffffff',
				cardColor: isDark.value ? BRAND_THEME.surface : '#ffffff',
				modalColor: isDark.value ? BRAND_THEME.surface : '#ffffff',
				popoverColor: isDark.value ? BRAND_THEME.surface : '#ffffff',
			},
			Menu: {
				borderRadius: globalBoxRadius,
			},
			Skeleton: {
				borderRadius: globalBoxRadius,
			},
			Switch: {
				railColorActive: primaryColor,
			},
			Layout: {},
			Slider: {
				dotColor: primaryColor,
				// 进度条颜色
				fillColor: primaryColor,
				fillColorHover: primaryHoverColor,
			},
			Progress: {
				fillColor: primaryColor,
			},
			Input: {
				borderFocus: `1px solid ${isDark.value ? primaryDarkColor : primaryColor}`,
				borderHover: `1px solid ${isDark.value ? primaryDarkColor : primaryColor}`,
			},
			Button: {
				borderRadiusTiny: globalBoxRadius,
				borderRadiusSmall: globalBoxRadius,
				borderRadiusMedium: globalBoxRadius,
				borderRadiusLarge: globalBoxRadius,
				colorPrimary: isDark.value ? primaryDarkColor : primaryColor,
				colorHoverPrimary: primaryHoverColor,
				colorFocusPrimary: primaryHoverColor,
				colorPressedPrimary: primaryPressedColor,
				borderPrimary: `1px solid ${isDark.value ? primaryDarkColor : primaryColor}`,
				borderHoverPrimary: `1px solid ${primaryHoverColor}`,
				borderFocusPrimary: `1px solid ${primaryHoverColor}`,
				borderPressedPrimary: `1px solid ${primaryPressedColor}`,
				textColorPrimary: BRAND_THEME.onPrimary,
				textColorHoverPrimary: BRAND_THEME.onPrimary,
				textColorFocusPrimary: BRAND_THEME.onPrimary,
				textColorPressedPrimary: BRAND_THEME.onPrimary,
			},
			Tag: {
				borderRadius: globalBoxRadius,
			},
			Avatar: {
				borderRadius: globalBoxRadius,
			},
			Image: {
				borderRadius: globalBoxRadius,
			},
		}
	})

	watch(
		() => isDark.value,
		(dark) => {
			if (dark) document.documentElement.classList.add('dark')
			else document.documentElement.classList.remove('dark')
		},
		{ immediate: true, deep: true, flush: 'post' }
	)

	return { theme, themeOverrides }
}
