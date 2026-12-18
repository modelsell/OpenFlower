<script setup lang="ts">
import { fetchCollectAppAPI, fetchDelMineAppAPI } from '@/api/appStore'
import { useAppCatStore } from '@/store'
import { useMessage } from 'naive-ui'
type App = Tp.InternetModelInfo | Tp.ModelInfoApp | Tp.ChatAppModelInfo
const props = defineProps<{
	item: Tp.ModelInfoApp | Tp.InternetModelInfo | Tp.ChatAppModelInfo
	type: 'app' | 'chat'
}>()
const ms = useMessage()
const $emits = defineEmits(['collect', 'runApp', 'handlerEditApp'])
const appCatStore = useAppCatStore()

const isInternetModelType = (item: App) => {
	return 'description' in item
}
const isChatAppModelInfo = (item: App) => {
	return 'appName' in item
}
const isModelInfoApp = (item: App) => {
	return 'isGpts' in item
}
const itemInfo = computed(() => props.item)
const coverImg = computed(() => {
	if (isInternetModelType(itemInfo.value)) {
		return itemInfo.value.favicon
	}
	if (isChatAppModelInfo(itemInfo.value) || isModelInfoApp(itemInfo.value)) {
		return itemInfo.value.coverImg
	}
})
const title = computed(() => {
	if (isInternetModelType(itemInfo.value)) {
		return itemInfo.value.title
	}
	if (isChatAppModelInfo(itemInfo.value)) {
		return itemInfo.value.appName
	}
	return itemInfo.value.name
})
const desc = computed(() => {
	if (isInternetModelType(itemInfo.value)) {
		return itemInfo.value.description
	}
	if (isChatAppModelInfo(itemInfo.value)) {
		return itemInfo.value.appDes
	}
	return itemInfo.value.des
})
const isGpts = computed(() => {
	if (isInternetModelType(itemInfo.value)) {
		return true
	}
	if (isModelInfoApp(itemInfo.value)) {
		return itemInfo.value.isGpts
	}
	return false
})
const cateImg = computed(() => {
	if (isInternetModelType(itemInfo.value)) {
		return false
	}
	if (isChatAppModelInfo(itemInfo.value)) {
		return false
	}
	return itemInfo.value.catImg
})
const catName = computed(() => {
	if (isInternetModelType(itemInfo.value)) {
		return false
	}
	if (isChatAppModelInfo(itemInfo.value)) {
		return false
	}
	return itemInfo.value.catName
})

/* 加入取消收藏 */
async function handleCollect(app: Tp.ChatAppModelInfo) {
	app.loading = true
	try {
		const res: any = await fetchCollectAppAPI({ appId: app.appId })
		ms.success(res.data)
		await appCatStore.queryMineApps()
		app.loading = false
	} catch (error) {
		app.loading = false
	}
}
async function handleDelApp(app: Tp.ChatAppModelInfo) {
	const res: any = await fetchDelMineAppAPI({ id: app.appId })
	ms.success(res.data)
	appCatStore.queryMineApps()
}
const handlerEditApp = (app: Tp.ChatAppModelInfo) => {
	$emits('handlerEditApp', app)
}
</script>

<template>
	<div
		v-if="item"
		class="bg-[#F7F7FA] dark:bg-[#18181c] primaryRadius flex flex-col justify-center items-center min-h-[230px] gap-[8px] px-4 cursor-pointer relative overflow-hidden pl-[20px] border dark:border-[#000]">
		<div class="absolute top-[-45px] blur-[40px]">
			<img
				class="w-[65px] h-[65px]"
				:src="coverImg" />
		</div>
		<div class="w-full flex flex-col">
			<span
				class="w-16 h-16 flex justify-center items-center primaryRadius overflow-hidden shadow-md mr-5 border border-[#00000014]">
				<img :src="coverImg" />
			</span>
			<div class="flex flex-col gap-[8px]">
				<span
					class="break-all text-lg font-semibold tracking-wide text-[#333] dark:text-[#ffffff] pt-[10px]">
					<n-ellipsis :line-clamp="1">{{ title }}</n-ellipsis>
				</span>
				<p class="break-all overflow-hidden text-gray-400 w-full text-[12px]">
					<n-ellipsis :line-clamp="2">
						{{ desc }}
					</n-ellipsis>
				</p>
				<div class="flex gap-[5px]">
					<div
						v-if="isGpts"
						class="flex items-center text-[12px] text-[#666666] font-bold bg-[#97FE76] dark:bg-[#89ffdc] primaryRadius px-[8px] py-[2px] gap-[2px] cursor-pointer">
						GPTS
					</div>
					<div
						class="flex items-center text-[12px] text-[#666666] bg-[#E9E9E9] dark:bg-[#080707] primaryRadius px-[8px] py-[2px] gap-[2px] cursor-pointer"
						v-if="
							!isInternetModelType(item) &&
							item.catId &&
							!isChatAppModelInfo(item)
						">
						<img
							class="w-[17px] h-[17px]"
							v-if="cateImg"
							:src="cateImg"
							alt="" />
						<span
							class=""
							v-if="catName"
							>{{ catName }}</span
						>
					</div>
				</div>
			</div>
		</div>
		<div
			class="w-full flex justify-between mt-3"
			v-if="isChatAppModelInfo(item)">
			<NPopconfirm
				v-if="item.appRole === 'system' || item.public"
				placement="bottom"
				@positive-click.stop="handleCollect(item)">
				<template #trigger>
					<NButton
						size="tiny"
						ghost
						:loading="item.loading"
						@click.stop>
						<template #icon>
							<SvgIcon
								icon="clarity:favorite-line"
								class="text-base" />
						</template>
						取消收藏
					</NButton>
				</template>
				确认取消收藏该应用吗？
			</NPopconfirm>
			<div class="flex">
				<NSpace>
					<NPopconfirm
						v-if="item.appRole === 'user' && !item.public"
						placement="bottom"
						@positive-click.stop="handleDelApp(item)">
						<template #trigger>
							<NButton
								size="tiny"
								ghost
								:loading="item.loading"
								@click.stop>
								<template #icon>
									<SvgIcon
										icon="mdi-light:delete"
										class="text-base" />
								</template>
								删除应用
							</NButton>
						</template>
						确认移除创建的应用吗？
					</NPopconfirm>
					<div class="flex space-x-[10px]">
						<NButton
							v-if="item.appRole === 'user' && !item.public"
							size="tiny"
							ghost
							:loading="item.loading"
							@click.stop="handlerEditApp(item)">
							<template #icon>
								<SvgIcon
									icon="mdi-light:delete"
									class="text-base" />
							</template>
							编辑应用
						</NButton>
						<SvgIcon
							icon="codicon:run-all"
							class="run-icon text-xl text-[--primaryColor]" />
						<SvgIcon
							v-if="item.status === 3"
							icon="icon-park-twotone:mark"
							class="text-xl text-[--primaryColor] absolute right-3 top-3" />
					</div>
				</NSpace>
			</div>
		</div>
	</div>
</template>

<style scoped></style>
