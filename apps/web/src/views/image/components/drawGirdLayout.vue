<script setup lang="ts">
import {} from 'vue'
import WishGridLayout from '@/components/common/WishGridLayout.vue'
import WishGridCard from '@/components/common/WishGridCard.vue'
defineProps<{
	items: Tp.DrawImgInfo[]
}>()
type cateBtnName = '变幻' | '扩展' | '平移' | '放大' | '微调' | '未知' | '重绘'
const cateBtnNames: cateBtnName[] = [
	'变幻',
	'扩展',
	'平移',
	'放大',
	'微调',
	'重绘',
	'未知',
]

const computedCateMenus = () => {
	return []
}
</script>
<template>
	<WishGridLayout :items="items">
		<template v-slot:default="{ item }">
			<WishGridCard
				:is-error="item.status == 4 || item.status == 5"
				:is-loading="item.status == 1 || item.status == 2"
				:is-success="item.status == 3"
				:img-src="''"
				:progress="item.progress"
				:show-top-right="item.status == 3"
				:priveiwImg="''">
				<template #topRightContent>
					<!-- <div
						v-for="(tar, i) in []"
						:key="i">
						<div
							class="flex items-center justify-center"
							v-if="cateBtns[tar.cate].btns.length > 0">
							<n-dropdown
								trigger="click"
								:options="[
									{
										key: 'render',
										type: 'render',
										render: () => renderFn(tar),
									},
								]">
								<div
									class="flex items-center font-bold space-x-[8px] cursor-pointer">
									<SvgIcon
										:icon="tar.icon"
										class="text-[16px] pt-[1px]" />
									<span>{{ tar.cate }}</span>
								</div>
							</n-dropdown>
							<n-divider
								vertical
								v-if="i != computedCateMenus.length - 1"></n-divider>
						</div>
					</div> -->
				</template>
				<template #bottomLeftContent>
					<!-- <div
						v-if="imgSeedInfo && imgSeedInfo.promptEn && isGetImg"
						class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]">
						<NTooltip>
							<template #trigger>
								<SvgIcon
									@click="promptModal = true"
									icon="lucide:copy"
									class="text-[18px]"
							/></template>
							复制提示词
						</NTooltip>
					</div>
					<div
						class="flex space-x-[5px] cursor-pointer"
						v-if="info.message_id && isGetImg && !promptEnArr.length"
						@click="sendGetSeed">
						<span> Seed </span>
						<span class="text-[#7A808A]">{{
							speedCode || info.seed_id || '获取种子'
						}}</span>
					</div> -->
				</template>
				<template #bottomRightContent>
					<!-- <n-button
						@click="downloadFileSimple(fileImg)"
						secondary
						v-if="statusType == 'primary'">
						<div
							class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]">
							<SvgIcon
								icon="mingcute:download-line"
								class="text-[18px]" />
							<span>下载</span>
						</div>
					</n-button>
					<n-popconfirm @positive-click="handleDeleteDraw">
						<template #trigger>
							<n-button secondary>
								<div
									class="flex items-center gap-1 cursor-pointer text-[black] dark:text-[white]">
									<SvgIcon
										icon="mingcute:delete-2-line"
										class="text-[18px]" />
									<span>删除</span>
								</div>
							</n-button>
						</template>
						<span class="text-[black] dark:text-[white]">确认删除吗?</span>
					</n-popconfirm> -->
				</template>
			</WishGridCard>
		</template>
	</WishGridLayout>

	<!-- <NModal
		:style="{
			width: modelWidth,
		}"
		v-model:show="promptModal"
		preset="card"
		title="提示词"
		@close="promptModal = false"
		class="!w-[545px] h-[670px] relative">
		<div class="h-[600px] relative pb-[20px]">
			<WishScrollBar hideBg>
				<blockquote
					class="w-full overflow-hidden flex-col flex space-y-[15px]"
					v-if="promptEnArr.length == 0 && imgSeedInfo && imgSeedInfo.promptEn">
					<span>{{ removeSrefCref(removeImgUrl(imgSeedInfo.promptEn)) }}</span>
					<n-button
						@click="copDStr(imgSeedInfo.promptEn)"
						secondary
						>复制</n-button
					>
				</blockquote>
				<span
					v-else
					class="flex flex-col space-y-[10px]">
					<span
						class="flex flex-col"
						v-for="(str, i) in promptEnArr"
						:key="i">
						<span>
							{{ str }}
						</span>
						<n-button
							@click="copDStr(str)"
							secondary
							>复制</n-button
						>
					</span>
				</span></WishScrollBar
			>
		</div>
	</NModal> -->
</template>
<style scoped lang="less">
//
</style>
