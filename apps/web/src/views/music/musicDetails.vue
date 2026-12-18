<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MusicProgress from './components/MusicProgress.vue'
import MusicCover from './components/MusicCover.vue'
import MusicTray from './components/MusicTray.vue'
import defaultImg from '@/assets/music/0.png'
import { secondToMin } from '@/utils/wishCommon'
import { useBasicLayout } from '@/hooks/useBasicLayout'
import aiMusicApi from '@/api/aiMusic'
const route = useRoute()
const router = useRouter()
const { isMobile, isSmallLg } = useBasicLayout()
const message = useMessage()
const details = ref<Tp.MusicInfo>()
const musicVideoRef = ref<HTMLVideoElement>()
// 音乐 总秒数
const activeMusicSecond = ref(0)
// 音乐字符串 时间长度
const activeMusicMin = ref('')
// 音乐字符串 已播放时间
const activeMusicPlayMin = ref('')
// 播放进度
const activeMusicProgress = ref(0)
// 播放状态
const activeMusicStatus = ref(false)
const getInfo = async () => {
	try {
		const id = Number(route.query.id)
		if (!Number.isSafeInteger(id) || id <= 0) return
		const res = await aiMusicApi.getMusicDetail({ id })
		details.value = res.data
	} catch (err) {}
}
// 进度条拖动改变播放进度
const changeProgress = (v: number) => {
	if (musicVideoRef.value)
		musicVideoRef.value.currentTime = (v / 100) * activeMusicSecond.value
}
const activeSwiper = ref(0)
const onUpdateCurrentIndex = (index: number) => {
	activeSwiper.value = index
}
onMounted(() => {
	if (route.query.id) getInfo()

	// 给音乐添加监听
	if (musicVideoRef.value) {
		// 音乐播放进度更新
		musicVideoRef.value.addEventListener('timeupdate', () => {
			if (musicVideoRef.value) {
				if (musicVideoRef.value.currentTime === activeMusicSecond.value) {
					activeMusicProgress.value = 0
				} else {
					// 播放进度
					activeMusicProgress.value = Math.floor(
						(musicVideoRef.value.currentTime / activeMusicSecond.value) * 100
					)
					// 播放时间
					activeMusicPlayMin.value = secondToMin(
						musicVideoRef.value.currentTime
					)
				}
				// console.log("activeMusicProgress", activeMusicProgress.value);
			}
		})
		// 获取音乐总时长
		musicVideoRef.value.addEventListener('loadedmetadata', () => {
			if (musicVideoRef.value) {
				const { duration } = musicVideoRef.value
				// 总秒数
				activeMusicSecond.value = duration
				// 总时间
				activeMusicMin.value = secondToMin(duration)
			}
		})
		// video加载完毕后自动播放
		musicVideoRef.value.addEventListener('canplay', () => {
			if (musicVideoRef.value && activeMusicStatus.value)
				musicVideoRef.value.play()
		})
		// 详情页只播放当前歌曲
		musicVideoRef.value.addEventListener('ended', () => {
			activeMusicStatus.value = false
			activeMusicProgress.value = 0
			activeMusicPlayMin.value = '00:00'
		})
	}
})
onBeforeUnmount(() => {
	if (musicVideoRef.value) {
		musicVideoRef.value.removeEventListener('timeupdate', () => {})
		musicVideoRef.value.removeEventListener('loadedmetadata', () => {})
		musicVideoRef.value.removeEventListener('canplay', () => {})
		musicVideoRef.value.removeEventListener('ended', () => {})
	}
})
// 控制音乐播放
watch(
	() => activeMusicStatus.value,
	async (v) => {
		if (musicVideoRef.value && details.value) {
			try {
				if (v) {
					await musicVideoRef.value.play()
					console.log('音乐播放')
				} else {
					musicVideoRef.value.pause()
					console.log('音乐暂停')
				}
			} catch (error) {
				activeMusicStatus.value = false
				message.error('音乐播放失败')
			}
		}
	}
)
watch(
	() => details.value,
	(v) => {
		if (v?.musicUrl && musicVideoRef.value) {
			musicVideoRef.value.src = v.musicUrl
		}
	}
)
</script>

<template>
	<video
		ref="musicVideoRef"
		class="w-0 h-0" />
	<div v-if="!isMobile">
		<div class="h-[85vh] pt-[30px]">
			<n-button
				class="pt-[50px]"
				strong
				secondary
				round
				style="margin-left: 30px"
				@click="router.go(-1)">
				返回
			</n-button>
			<div
				v-if="details"
				class="content flex relative justify-center pr-[30px]">
				<div class="relative w-[350px] h-[350px] mr-[104px] img">
					<img
						draggable="false"
						class="absolute z-[10] left-[50%] translate-x-[-50%] w-[330px] h-[350px]"
						src="../../assets/Subtract.png"
						alt="" />
					<img
						draggable="false"
						class="absolute left-[50%] translate-x-[-50%] top-[120px] w-[120px] h-[120px]"
						:src="details.imageUrl || defaultImg"
						alt="" />
				</div>
				<div class="details">
					<div class="text-[38px] font-bold">
						{{ details.title }}
					</div>
					<div class="my-[18px] text-[#7d7a85] text-[14px]">
						<span>风格:{{ details.chnCatName }}</span
						><span class="ml-[50px]">发布时间:{{ details.createdAt }}</span>
					</div>
					<!-- ph:play-circle-fill -->
					<div
						class="flex justify-center items-center bg-[--primaryColor] rounded-[40px] w-[120px] h-[40px] text-[#fff] cursor-pointer mb-[42px]"
						@click="activeMusicStatus = !activeMusicStatus">
						<SvgIcon
							v-if="!activeMusicStatus"
							icon="gravity-ui:play-fill"
							class="text-[18px] mr-[5px]" />
						<SvgIcon
							v-else
							icon="gravity-ui:pause-fill"
							class="text-[18px] mr-[5px]" />播放歌曲
					</div>
					<div class="lyric relative w-[200px] h-[350px]">
						<n-scrollbar>
							<div
								class="lyric-item text-center whitespace-pre-line text-[18px]">
								{{ details.lyrics || '暂无歌词' }}
							</div>
						</n-scrollbar>
					</div>
				</div>
			</div>
			<!-- <ImgLyric mode="List" :active-music-info="details" /> -->
		</div>
		<n-card
			class="h-[10%] min-h-[55px] w-full"
			size="small">
			<div class="w-full h-full flex items-center">
				<div class="w-[250px]">
					<MusicCover
						mode="List"
						:info="details" />
				</div>
				<div class="w-[calc(100%-250px)]">
					<MusicProgress
						mode="List"
						:play-min="activeMusicPlayMin"
						:music-status="activeMusicStatus"
						:min="activeMusicMin"
						:progress="activeMusicProgress"
						:no="true"
						@change-progress="changeProgress"
						@change-music-status="activeMusicStatus = !activeMusicStatus" />
				</div>
			</div>
		</n-card>
	</div>
	<template v-else>
		<SvgIcon
			@click="router.go(-1)"
			icon="gravity-ui:chevron-left"
			class="text-[18px] mr-[5px] absolute top-2 left-2" />
		<div
			v-if="details"
			class="flex w-full justify-center pt-[10px] flex-col px-4 gap-4">
			<div class="h-[400px] flex flex-col gap-[10px]">
				<div class="flex justify-center items-center gap-4">
					<div
						v-for="i in 2"
						:key="i"
						class="w-[8px] h-[8px] rounded-[50%] cursor-pointer"
						:class="
							i - 1 === activeSwiper ? 'bg-[--primaryColor]' : 'bg-[#EBECF5]'
						"
						@click="onUpdateCurrentIndex(i - 1)" />
				</div>
				<n-carousel
					v-model:current-index="activeSwiper"
					keyboard
					direction="horizontal"
					touchable
					dot-placement="top"
					:show-dots="false"
					@change="onUpdateCurrentIndex">
					<n-carousel-item>
						<div class="flex w-full h-full justify-center">
							<MusicTray
								:info="details"
								:w="400"
								:h="400"
								:top="140" />
						</div>
					</n-carousel-item>
					<n-carousel-item>
						<div class="flex flex-col whitespace-line relative w-full h-full">
							<WishScrollBar>
								<div
									class="text-center whitespace-pre-line w-[240px] m-auto"
									v-safe-html="details.lyrics" />
							</WishScrollBar>
						</div>
					</n-carousel-item>
				</n-carousel>
			</div>
			<div
				class="flex flex-col w-full"
				:class="`${isSmallLg ? 'absolute bottom-0 left-0 px-10' : ''}`">
				<div class="flex flex-col gap-2">
					<span class="font-bold text-[18px]">
						{{ details.title }}
					</span>
					<span class="text-[#7C7D80]">{{ details.categoryName }}</span>
				</div>

				<div class="flex">
					<MusicProgress
						mode="Info"
						:play-min="activeMusicPlayMin"
						:music-status="activeMusicStatus"
						:min="activeMusicMin"
						:progress="activeMusicProgress"
						:no="true"
						@change-progress="changeProgress"
						@change-music-status="activeMusicStatus = !activeMusicStatus"
						@show-lyric="onUpdateCurrentIndex(1)" />
				</div>
			</div>
		</div>
	</template>
</template>

<style scoped lang="less">
@media only screen and (max-width: 767px) {
	.content {
		// flex-direction: column;
		padding: 20px;

		.img {
			margin-right: 0;
		}
	}

	.details {
		position: absolute;
		top: 350px;
		padding: 40px 20px 20px;
	}
}
</style>
