import { ref, onMounted, onUnmounted } from 'vue'

export default function useWinInfo() {
	// 获取视窗高宽
	const winWidth = ref(window.innerWidth)
	const winHeight = ref(window.innerHeight)

	const updateDimensions = () => {
		winWidth.value = window.innerWidth
		winHeight.value = window.innerHeight
	}

	// 监听视窗变化
	onMounted(() => {
		window.addEventListener('resize', updateDimensions)
	})

	onUnmounted(() => {
		window.removeEventListener('resize', updateDimensions)
	})

	return { winWidth, winHeight }
}
