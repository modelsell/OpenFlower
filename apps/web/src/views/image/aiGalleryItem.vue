<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { NSpin, NEmpty, NImage, NTag } from 'naive-ui'
import { homeStore, useChatStore } from '@/store'
import { getMjAll, localGet, loadGallery, url2base64More } from '@/api'

defineEmits(['close'])

interface GallerySource {
	imageUrl?: string
	imageUrls?: Array<string | { url: string }>
	prompt?: string
	promptEn?: string
	action?: string
	startTime: number
}

interface GalleryImage {
	key: string
	src: string
	prompt?: string
	action?: string
	time: number
	loaded: boolean
}

const chatStore = useChatStore()
const loading = ref(false)
const previewUrl = ref('')
const showImg = ref<InstanceType<typeof NImage>>()
const list = ref<GalleryImage[]>([])

function galleryImages(id: string | number, source: GallerySource): GalleryImage[] {
	const urls = Array.isArray(source.imageUrls) && source.imageUrls.length
		? source.imageUrls
		: undefined
	return (urls ?? [source.imageUrl]).flatMap((image, index) => {
		const src = typeof image === 'string' ? image : image?.url
		if (!src) return []
		return [{
			key: 'img:' + id + (urls ? '_' + index : ''),
			src,
			prompt: source.prompt || source.promptEn,
			action: source.action,
			time: source.startTime,
			loaded: false,
		}]
	})
}

async function loadImages() {
	loading.value = true
	try {
		const images = homeStore.myData.session.isApiGallery
			? (await loadGallery()).flatMap(item => galleryImages(item.id, item))
				.sort((a, b) => b.time - a.time)
			: (await getMjAll(chatStore.$state)).flatMap(item =>
				item.mjID && item.opt ? galleryImages(item.mjID, item.opt) : [])
		await Promise.all(images.map(async item => {
			const cached = await localGet(item.key).catch(() => null)
			if (typeof cached === 'string' && cached) item.src = cached
		}))
		list.value = images
	} catch {
		list.value = []
	} finally {
		loading.value = false
	}
}

function onImageLoad(item: GalleryImage) {
	item.loaded = true
	if (homeStore.myData.session.isApiGallery && !item.src.startsWith('data:')) {
		// Cache only visible images and keep signed URLs on the original host.
		void url2base64More(item.src, item.key).catch(() => {})
	}
}

async function goShow(item: GalleryImage) {
	previewUrl.value = item.src
	await nextTick()
	showImg.value?.click()
}

void loadImages()
</script>
<template>
	<div v-if="list.length" class="gallery">
		<div v-for="item in list" :key="item.key"
			class="gallery-card bg-white dark:bg-[#24272e] primaryRadius overflow-hidden cursor-pointer group/item relative">
			<img
				:src="item.src"
				:alt="item.prompt || item.action || ''"
				class="block w-full"
				loading="lazy"
				@load="onImageLoad(item)"
				@error="item.loaded = true"
				@click="goShow(item)" />
			<div
				class="absolute inset-0 pointer-events-none"
				v-if="!item.loaded">
				<div class="flex justify-center items-center w-full h-full">
					<n-spin size="large" />
				</div>
			</div>
			<div
				class="absolute pointer-events-none w-full bottom-0 backdrop-blur-sm text-white/70 invisible group-hover/item:visible">
				<div class="p-3">
					<div class="line-clamp-2 text-[13px]">
						<template v-if="item.prompt">{{ item.prompt }}</template>
						<NTag
							v-else-if="item.action == 'SWAP_FACE'"
							type="success"
							size="small"
							round
							v-safe-html="$t('mjchat.face')"></NTag>
						<NTag
							v-else-if="item.action == 'BLEND'"
							type="success"
							size="small"
							round
							v-safe-html="$t('mjchat.blend')"></NTag>
						<NTag
							v-else
							type="success"
							size="small"
							round
							>{{ item.action }}</NTag
						>
					</div>
					<div class="line-clamp-1 text-[12px] text-right">
						{{ new Date(item.time).toLocaleString() }}
					</div>

				</div>
			</div>
		</div>
	</div>
	<div
		v-else-if="loading"
		class="w-full h-full flex justify-center items-center">
		<n-spin size="large" />
		<div>Loading....</div>
	</div>
	<div
		v-else
		class="w-full h-full flex justify-center items-center">
		<n-empty :description="$t('mjchat.noproduct')" />
	</div>

	<NImage
		:src="previewUrl"
		ref="showImg"
		v-if="previewUrl"
		:width="1" />
</template>

<style scoped>
.gallery {
	column-count: 6;
	column-gap: 10px;
}

.gallery-card {
	break-inside: avoid;
	min-height: 80px;
	margin-bottom: 10px;
}

@media (max-width: 1600px) { .gallery { column-count: 5; } }
@media (max-width: 1200px) { .gallery { column-count: 4; } }
@media (max-width: 800px) { .gallery { column-count: 3; } }
@media (max-width: 500px) { .gallery { column-count: 2; } }
</style>
