<script setup lang="ts">
import { ref } from 'vue'
const props = defineProps(['diaShow', 'closeDia'])
const emit = defineEmits(['updateKeyWord'])

const diaList = ref([
	{ name: '通用' },
	{ name: '动漫' },
	{ name: '摄影' },
	{ name: '3D动漫' },
	{ name: '插画' },
])
const isStyle = ref(0)
function chooseStyle(idx: number) {
	isStyle.value = idx
}
const disabled2 = ref(false)

const items = ref([
	{ id: 0, name: '大师作品' },
	{ id: 1, name: '大镜头' },
	{ id: 2, name: '小精灵' },
	{ id: 3, name: '中二' },
])

const isSelected = ref(items.value.map(() => false))
const selectedItems = ref([])
function toggleSelection(item) {
	isSelected.value[item.id] = !isSelected.value[item.id]

	const idx = selectedItems.value.findIndex((i) => i.id === item.id)
	if (idx !== -1) {
		selectedItems.value.splice(idx, 1)
	} else {
		selectedItems.value.push(item)
	}
}
function modelOpen() {
	selectedItems.value = []
	isSelected.value = []
}
function addDesc() {
	props.closeDia()
	emit('updateKeyWord', selectedItems.value)
}
</script>
<template>
	<!-- 提示框 -->
	<n-modal
		v-model:show="props.diaShow"
		@after-enter="modelOpen()"
		class="myMod h-[600px]">
		<n-card
			style="width: 920px"
			title="关键词推荐"
			:bordered="false"
			size="huge"
			role="dialog"
			aria-modal="true">
			<template #header-extra>
				<div
					class="mt-[-36px] mr-[-20px] text-[20px] cursor-pointer"
					@click="props.closeDia">
					<SvgIcon icon="ep:close-bold"></SvgIcon>
				</div>
			</template>
			<n-tabs
				type="line"
				animated>
				<n-tab-pane
					name="oasis"
					tab="画面优化">
					<div class="mt-[10px]">
						<div class="tip">画质提升(6)</div>
						<div class="flex mt-[10px]">
							<div
								v-for="(item, i) in items"
								:key="i"
								@click="toggleSelection(item)"
								:class="[
									isSelected[i] ? 'text-[#edcf83]  border-[#edcf83]' : '',
								]"
								class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
								{{ item.name }}
							</div>
						</div>
					</div>
				</n-tab-pane>
				<n-tab-pane
					name="the beatles"
					tab="镜头视角">
					<div class="mt-[10px]">
						<div class="tip">镜头类型(6)</div>
						<div class="flex mt-[10px]">
							<div
								class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
								全景
							</div>
							<div
								class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
								中景镜头
							</div>
						</div>
					</div>
				</n-tab-pane>
				<n-tab-pane
					name="man"
					tab="人物形象">
					<n-scrollbar style="max-height: 320px">
						<div class="mt-[10px]">
							<div class="mb-[20px]">
								<div class="tip">种族职业(6)</div>
								<div class="flex mt-[10px]">
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										精灵
									</div>
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										小恶魔
									</div>
								</div>
							</div>
							<div class="mb-[20px]">
								<div class="tip">姿势动作(6)</div>
								<div class="flex mt-[10px]">
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										精灵
									</div>
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										小恶魔
									</div>
								</div>
							</div>
							<div class="mb-[20px]">
								<div class="tip">服饰搭配(6)</div>
								<div class="flex mt-[10px]">
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										精灵
									</div>
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										小恶魔
									</div>
								</div>
							</div>
							<div class="mb-[20px]">
								<div class="tip">五官表情(6)</div>
								<div class="flex mt-[10px]">
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										精灵
									</div>
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										小恶魔
									</div>
								</div>
							</div>
							<div class="mb-[20px]">
								<div class="tip">发型发色(6)</div>
								<div class="flex mt-[10px]">
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										精灵
									</div>
									<div
										class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
										小恶魔
									</div>
								</div>
							</div>
						</div>
					</n-scrollbar>
				</n-tab-pane>
				<n-tab-pane
					name="draw"
					tab="绘画风格">
					<div class="mt-[10px]">
						<div class="tip">风格(6)</div>
						<div class="flex mt-[10px]">
							<div
								class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
								全景
							</div>
							<div
								class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
								中景镜头
							</div>
						</div>
					</div>
				</n-tab-pane>
				<n-tab-pane
					name="color"
					tab="颜色选择">
					<div class="flex mt-[10px] flex-wrap">
						<div
							v-for="(i, ii) in 50"
							class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
							全景
						</div>
					</div>
				</n-tab-pane>
				<n-tab-pane
					name="leather"
					tab="皮料分类">
					<div class="flex mt-[10px] flex-wrap">
						<div
							v-for="(i, ii) in 50"
							class="dark:bg-[#353944] border mr-[10px] mb-[10px] primaryRadius px-[16px] py-[5px] cursor-pointer">
							全景
						</div>
					</div>
				</n-tab-pane>
			</n-tabs>
			<template #footer>
				<div class="flex items-center justify-end">
					<div
						class="!bg-[#edcf83] !text-[#171610] flex flex-col primaryRadius overflow-hidden px-[16px] py-[6px] cursor-pointer hover:border-[#fff] mr-[10px]"
						@click="addDesc">
						添加文本描述
					</div>
					<div
						class="!bg-[#edcf83] !text-[#171610] flex flex-col primaryRadius overflow-hidden px-[16px] py-[6px] cursor-pointer hover:border-[#fff]"
						@click="addDesc">
						替换当前文本描述
					</div>
				</div>
			</template>
		</n-card>
	</n-modal>
</template>

<style scoped>
.tip::before {
	content: '';
	height: 13px;
	width: 4px;
	border-radius: 2px;
	background-color: #edcf83;
	display: inline-block;
	margin-right: 6px;
	transform: translateY(1px);
}
.n-tabs.n-tabs--line-type .n-tabs-tab.n-tabs-tab--active {
	color: #f00;
}
</style>
