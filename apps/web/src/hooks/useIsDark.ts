import { computed } from 'vue'
import { useAppStore } from '@/store'

export function useIsDark() {
	const appStore = useAppStore()

	const isDark = computed(() => {
		return appStore.theme === 'dark'
	})

	return isDark
}
