<script setup lang="ts">
import {} from 'vue'
import { useMessage } from 'naive-ui'
import MusicProgress from './MusicProgress.vue'
import MusicCover from './MusicCover.vue'
import MusicBlock, { DropTypes } from './MusicBlock.vue'
import WishScrollBar from '@/components/common/WishScrollBar.vue'
import ImgLyric from './ImgLyric.vue'
import { useBasicLayout } from '@/hooks/useBasicLayout'
const { isMobile } = useBasicLayout()
const props = defineProps<{
	List: Tp.MusicInfo[]
	count?: number
	activeMusicInfo?: Tp.MusicInfo | undefined
	min?: string
	progress?: number
	activeMusicPlayMin?: string
	musicStatus?: boolean
	isEdit?: boolean
}>()
const isEdit = ref(false)
watch(
	() => props.isEdit,
	() => {
		isEdit.value = props.isEdit
	}
)
watch(
	() => isEdit.value,
	() => {
		$emits('update:isEdit', isEdit.value)
	}
)
const message = useMessage()
const $emits = defineEmits([
	'select',
	'del',
	'changeProgress',
	'changeMusicStatus',
	'nextMusic',
	'prevMusic',
	'touchEnd',
	'update:isEdit',
])
const selMusicNum = computed(() => {
	return props.List.filter((e) => e.isSel).length
})
const isSelAll = computed(() => {
	return props.List.every((e) => e.isSel)
})
const selAll = () => {
	const isSel = !isSelAll.value
	props.List.map((e) => {
		e.isSel = isSel
	})
}
const onCancelDel = () => {
	isEdit.value = !isEdit.value
	if (!isEdit.value) {
		props.List.map((e) => {
			e.isSel = false
		})
	}
}
const onOkDelAll = () => {
	const list = props.List.filter((e) => e.isSel)
	if (list.length === 0) {
		return message.warning('请选择要删除的歌曲!')
	}
	$emits('del', list)
}
const changeProgress = (v: number) => {
	$emits('changeProgress', v)
}
</script>
<template>
	<!--  -->
	<div class="h-full flex flex-col overflow-hidden">
		<div
			class="w-full h-[88%] primaryRadius p-4 flex"
			:class="`${isMobile ? '' : 'bg-[white] dark:bg-[#1C1E24] '}`">
			<div
				class="h-full"
				:class="`${isMobile ? 'w-[100%]' : 'w-[65%]'}`">
				<div
					class=""
					:class="`${isMobile ? 'h-[100px]' : 'h-[80px]'}`">
					<span class="font-bold text-[15px]">作品记录</span>
					<div class="flex gap-4 pt-[15px] items-center flex-wrap">
						<span>{{ count || 0 }} 首歌</span>
						<div
							class="flex gap-2 items-center"
							v-if="isEdit">
							<n-divider vertical />
							<span>
								<span>已选择</span>
								<span class="text-[--primaryColor] px-1">{{
									selMusicNum
								}}</span>
								<span>个作品</span>
							</span>
							<n-button @click="selAll">
								<div class="flex items-center">
									<n-checkbox v-model:checked="isSelAll"></n-checkbox>
									<span class="pl-2">{{ isSelAll ? '取消全选' : '全选' }}</span>
								</div>
							</n-button>
							<n-popconfirm @positive-click="onOkDelAll">
								<template #trigger>
									<n-button
										type="primary"
										tertiary>
										<div class="flex items-center gap-1">
											<SvgIcon icon="ic:outline-delete" />
											<span>删除</span>
										</div>
									</n-button>
								</template>
								确认删除选中歌曲吗?
							</n-popconfirm>
						</div>
						<n-divider vertical />
						<span
							v-if="!isMobile"
							class="text-[--primaryColor] cursor-pointer"
							@click="onCancelDel"
							>{{ isEdit ? '取消' : '管理' }}</span
						>
					</div>
				</div>
				<!-- <div class="h-[0.2%]"></div> -->
				<div
					class="relative"
					:class="`${isMobile ? 'top-[20px]' : 'h-[85%]'}`">
					<WishScrollBar @touchEnd="$emits('touchEnd')">
						<MusicBlock
							@select="(e: DropTypes) => $emits('select', e,info)"
							v-for="(info, i) in List"
							:info="info"
							:key="i"
							:isEdit="isEdit"
							mode="List" />
					</WishScrollBar>
				</div>
			</div>
			<div
				class="w-[35%] overflow-hidden"
				v-if="!isMobile">
				<ImgLyric
					mode="List"
					v-if="activeMusicInfo"
					:activeMusicInfo="activeMusicInfo" />
			</div>
		</div>
		<div
			class="h-[2%] bg-[#F7F7FA] dark:bg-[#353944]"
			v-if="!isMobile"></div>
		<n-card
			class="h-[10%] min-h-[55px] w-full"
			size="small"
			v-if="!isMobile">
			<div class="w-full h-full flex items-center">
				<div class="w-[250px]">
					<MusicCover
						mode="List"
						:info="activeMusicInfo" />
				</div>
				<div class="w-[calc(100%-250px)]">
					<MusicProgress
						mode="List"
						:playMin="activeMusicPlayMin"
						:musicStatus="musicStatus"
						:min="min"
						:progress="progress"
						@changeProgress="changeProgress"
						@changeMusicStatus="$emits('changeMusicStatus')"
						@nextMusic="$emits('nextMusic')"
						@prevMusic="$emits('prevMusic')" />
				</div>
			</div>
		</n-card>
	</div>
</template>
<style scoped lang="less">
/*  */
</style>
