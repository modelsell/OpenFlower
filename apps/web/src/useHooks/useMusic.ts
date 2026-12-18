import { secondToMin } from '@/utils/wishCommon'
import { onMounted, onUnmounted } from 'vue'

/**
 * @description:音乐播放Hooks
 * @returns {Object}
 * @returns {HTMLAudioElement} musicEle 音乐元素
 * @returns {Boolean} musicStatus 音乐播放状态
 * @returns {String} musicSrc 音乐地址
 * @returns {Number} musicSecond 音乐 总秒数 未格式化的
 * @returns {String} musicMin 音乐 总秒数 经过格式化的 分:秒
 * @returns {String} musicPlayMin 音乐字符串 已播放时间
 * @returns {Number} musicProgress 播放进度
 * @returns {Function} addPlayEndFn 添加音乐播放结束后的回调
 * @returns {Function} changeProgress 改变音乐播放进度
 */
export default function useMusi() {
	const musicEle =
		(document.querySelector('#music') as HTMLAudioElement) || new Audio()
	// 播放音乐的Src
	const musicSrc = ref('')
	// 音乐 总秒数
	const musicSecond = ref(0)
	// 音乐字符串 时间长度
	const musicMin = ref('')
	// 音乐字符串 已播放时间
	const musicPlayMin = ref('')
	// 播放进度
	const musicProgress = ref(0)
	// 播放状态
	const musicStatus = ref(false)
	const playEndArr = new Set<() => void>()

	/**
	 * @description:音乐播放 更新进度 更新时间
	 */
	const timeUpdate = () => {
		if (musicEle.currentTime === musicSecond.value) {
			musicProgress.value = 0
		} else {
			musicProgress.value = (musicEle.currentTime / musicSecond.value) * 100
			// 播放时间
			musicPlayMin.value = secondToMin(musicEle.currentTime)
		}
	}
	/**
	 * @description:获取音乐总时长
	 */
	const loadedmetadataFn = () => {
		const { duration } = musicEle
		// 总秒数
		musicSecond.value = duration
		// 总时间
		musicMin.value = secondToMin(duration)
	}

	/**
	 * @description:音乐准备好后播放音乐
	 */
	const canplayFn = () => {
		// musicEle && musicEle.play()
	}

	/**
	 * @description:音乐结束后触发的事件
	 */
	const playEnd = () => {
		playEndArr.forEach((fn) => fn())
	}

	watchEffect(() => {
		if (musicSrc.value !== musicEle.src) {
			musicEle.src = musicSrc.value
			if (musicStatus.value) {
				musicEle && musicEle.play()
			}
		}
	})

	/**
	 * @description:改变状态则停止播放音乐
	 */

	const stopMusic = () => {
		try {
			musicEle.pause()
			musicStatus.value = false
		} catch (error) {
			console.error('stopMusic', error)
		}
	}
	watchEffect(() => {
		if (musicStatus.value) {
			if (musicSrc.value) {
				musicEle.play()
			} else {
				stopMusic()
			}
		} else {
			stopMusic()
		}
	})

	onMounted(() => {
		musicEle.addEventListener('timeupdate', timeUpdate)
		musicEle.addEventListener('loadedmetadata', loadedmetadataFn)
		musicEle.addEventListener('canplay', canplayFn)
		musicEle.addEventListener('ended', playEnd)
		musicEle.addEventListener('error', (error) => {
			console.error('音乐加载失败', error)
			musicStatus.value = false
		})
	})
	onUnmounted(() => {
		stopMusic()
		musicEle.src = ''

		musicEle.removeEventListener('timeupdate', timeUpdate)
		musicEle.removeEventListener('loadedmetadata', loadedmetadataFn)
		musicEle.removeEventListener('canplay', canplayFn)
		musicEle.removeEventListener('ended', playEnd)
		musicEle.remove()
	})

	return {
		musicEle,
		// 播放状态
		musicStatus,
		// 播放地址
		musicSrc,
		// 音乐 总秒数 未格式化的
		musicSecond,
		// 音乐 总秒数 经过格式化的 分:秒
		musicMin,
		// 音乐字符串 已播放时间
		musicPlayMin,
		// 播放进度
		musicProgress,
		addPlayEndFn(fn: () => void) {
			playEndArr.add(fn)
		},
		changeProgress(val: number) {
			musicEle.currentTime = (val / 100) * musicSecond.value
		},
	}
}
