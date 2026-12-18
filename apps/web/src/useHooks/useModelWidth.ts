import { useBasicLayout } from '@/hooks/useBasicLayout'
import useWinInfo from '@/hooks/useWinInfo'
export default function useModelWidth(w = 500, min: number = 20) {
	const { isMobile } = useBasicLayout()
	const { winWidth } = useWinInfo()
	const modelWidth = computed(() => {
		return isMobile.value ? `${winWidth.value - min}px` : `${w}px`
	})
	return modelWidth
}
