<script setup lang="ts">
import { ref } from 'vue'
import discoverImage from '@/assets/discoverImg.png'
import animationImage from '@/assets/bg.png'

const typeList = ref([
	{ img: discoverImage, desc: '真实' },
	{ img: animationImage, desc: '二次元' },
])
const isType = ref(0)
function chooseType(idx: number) {
	isType.value = idx
}
const beseType = ref(null)
const type0ptions = ref([
	{
		label: '真实影像',
		value: 'song1',
	},
	{
		label: '二次元',
		value: 'song2',
	},
])
const iskind = ref(0)
const kind = ref([{ title: '推荐' }, { title: '我的' }, { title: '最近使用' }])
function chooseKind(idx: number) {
	iskind.value = idx
}

let styleList = ref([
	{
		desc: '赛博朋克0003',
	},
	{
		desc: '高达加急',
	},
	{
		desc: '日式侠客行',
	},
	{
		desc: '赛博朋克0003',
	},
	{
		desc: '赛博朋克0003',
	},
])
const isStyle = ref(0)
let hadStyle = ref([])

function chooseStyle(idx: number, item: any) {
	isStyle.value = idx

	// hadStyle.value.push(item)
}
let Rate = ref(0)
const isDelIcon = ref(false)
function goes() {
	console.log(123)
}
</script>

<template>
	<div class="mySlider px-[16px]">
		<n-tabs
			class="card-tabs"
			tab-style="font-weight:bold;"
			default-value="allSign"
			size="large"
			animated
			pane-wrapper-style="margin: 0 -4px;"
			pane-style="padding-left: 0px; padding-right: 0px; box-sizing: border-box; ">
			<n-tab-pane
				name="allSign"
				tab="综合模型">
				<div class="rounded-[8px] w-full bg-[#2B2B2B] rounded-[10px] pb-[10px]">
					<div class="flex">
						<div
							class="relative mr-[16px]"
							v-for="(item, idx) in typeList"
							:key="idx"
							@click="chooseType(idx)"
							:class="[
								isType === idx ? 'border border-[yellow] rounded-[10px]' : '',
							]">
							<img
								class="w-[100px] h-[70px]"
								:src="item.img"
								alt="" />
							<div
								class="bg-[rgba(0,0,0,.5)] rounded-[15px] absolute bottom-[2px] text-nowrap left-[50%] translate-x-[-50%] px-[10px] py-[1px]">
								<p class="text-[#fff] font-semibold">{{ item.desc }}</p>
							</div>
						</div>
					</div>
				</div>
			</n-tab-pane>
			<n-tab-pane
				name="styleSin"
				tab="风格模型">
				<div>
					<div class="flex">
						<div class="flex items-center w-[100px] mr-[10px]">
							<p class="mr-[5px]">基础模型</p>
							<!-- 提示 -->
							<n-popover
								trigger="hover"
								class="w-[300px]">
								<template #trigger>
									<SvgIcon icon="ep:question-filled"></SvgIcon>
								</template>
								<template #header>
									<div class="text-[14px] text-[#fff]">基础模型</div>
								</template>
								<div class="text-[#999] text-[12px] leading-[22px]">
									<p>
										作为文生图以及风格模型定制的基底大模型，可以按照不同场景进行匹配。
									</p>
									<p>【虚拟建模】：建模虚拟人、有光泽的场景或物体</p>
									<p>【3D二次元】：3D化的动画场景、角色或物体</p>
									<p>【写真模型】：人物写真、真人coser、人像摄影</p>
									<p>【二次元模型】：扁平化的动画场景、角色或物体</p>
									<p>【真实影像】：真实拍摄的场景、人物或物体</p>
								</div>
							</n-popover>
						</div>
						<div class="flex-1">
							<n-select
								v-model:value="beseType"
								:options="type0ptions" />
						</div>
					</div>
					<div class="bg-[#323232] w-full rounded-[10px] p-[10px] mt-[10px]">
						<div class="flex items-center justify-between mb-[10px]">
							<div class="flex items-center">
								<div
									class="text-[14px] text-[#c2c2c2] mr-[5px] px-[5px] rounded-[8px] py-[1px] cursor-pointer"
									:class="[iskind === idx ? 'bg-[#474747] text-[#fff]' : '']"
									v-for="(item, idx) in kind"
									:key="idx"
									@click="chooseKind(idx)">
									{{ item.title }}
								</div>
							</div>
							<p class="text-[14px] cursor-pointer text-[#ffc400]">全部风格</p>
						</div>
						<div class="flex items-center justify-between relative">
							<SvgIcon
								class="absolute left-[3px] text-[#999]"
								icon="ep:search"></SvgIcon>
							<input
								type="text"
								placeholder="搜索的关键词"
								class="my_search flex-1" />
							<div
								class="w-[80px] h-[30px] bg-[#000] rounded-[4px] opacity-30 flex items-center ml-[10px] justify-center">
								<span class="text-[#fff]"> 换一批</span>
								<SvgIcon
									class="text-[#fff] w-[20px] text-[16px] ml-[2px]"
									icon="ep:refresh"></SvgIcon>
							</div>
						</div>
						<div class="mt-[10px]">
							<n-scrollbar style="max-height: 300px">
								<n-grid
									x-gap="10"
									y-gap="10"
									:cols="3">
									<n-gi
										v-for="(item, idx) in styleList"
										:key="idx">
										<div
											class="style-preview w-[100%] relative h-[85px] bg-cover rounded-[6px] cursor-pointer"
											@click="chooseStyle(idx, item)"
											:class="[
												isStyle === idx
													? 'border-2 border-[yellow] rounded-[10px]'
													: '',
											]">
											<div
												class="bg-[rgba(0,0,0,.5)] rounded-[15px] absolute bottom-[2px] text-nowrap left-[50%] translate-x-[-50%] px-[5px]">
												<p
													class="text-[#fff] font-semibold overflow-hidden whitespace-nowrap text-ellipsis w-[60px]">
													{{ item.desc }}
												</p>
											</div>
										</div>
									</n-gi>
								</n-grid>
								<p class="text-center mt-[10px]">没有更多了</p>
							</n-scrollbar>
						</div>
					</div>
					<div
						class="bg-[#323232] w-full rounded-[10px] p-[10px] mt-[10px] flex items-end relative">
						<SvgIcon
							icon="ep:circle-close-filled"
							@click="goes"
							class="text-[#000] right-[1px] top-[-7px] absolute text-[24px]"></SvgIcon>
						<div class="relative">
							<img
								src="@/assets/avatar_old.png"
								class="w-[46px] h-[46px] xImg"
								alt="" />
							<SvgIcon
								icon="ep:circle-close-filled"
								@click="goes"
								class="text-[#000] delIcon right-[-9px] top-[-7px] absolute text-[24px]"></SvgIcon>
						</div>
						<div class="mx-[10px] w-[150px]">
							<p class="font-bold mb-[5px]">ox系列'精修摄影大片</p>
							<n-slider
								max="1"
								v-model:value="Rate"
								:step="0.01" />
						</div>
						<div
							class="border w-[40px] h-[26px] leading-[25px] text-center border-[#767676] bg-[#3c3c3c] text-[12px] font-bold text-[#fff] rounded-[4px] px-[3px]">
							{{ Rate }}
						</div>
					</div>
					<!-- 叠加风格 -->
					<div
						class="w-full h-[36px] my-[10px] rounded-[8px] border border-[#999999] flex items-center justify-center text-[#fff] text-[14px] font-bold cursor-pointer">
						<SvgIcon
							icon="ep:plus"
							class="mr-[5px] text-[#fff]"></SvgIcon>
						叠加风格
					</div>
				</div>
			</n-tab-pane>
		</n-tabs>
	</div>
</template>
<style scoped>
.style-preview {
  background-image: url('../../../assets/avatar_old.png');
}
.my_search {
	flex: 1;
	height: 30px;
	width: 100%;
	border: 0;
	outline: none;
	border-radius: 4px;
	padding: 0 20px;
	background: rgba(0, 0, 0, 0.3);
	color: #fff;
	font-size: 14px;
	font-weight: 600;
}
.delIcon {
	@apply hidden;
}
.xImg:hover + svg {
	@apply block;
}
</style>
