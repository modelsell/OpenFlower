<script setup>
import { ref, onMounted, computed } from 'vue'
import slider from './components/slider.vue'
import keyWord from '@/components/common/keyWord.vue'
import { useRoute } from 'vue-router'
const route = useRoute()
// 接收传参
const type = computed(() => route.query.type)

console.log(33, type.value)

const generateVal = ref('') //输入的数据
const randomText = ref('樱花树上满是樱花，微风下有樱花下落，摄影效果，伴有暖阳') //随机生成数据

// 选定数据
function choose_txt() {
	generateVal.value = randomText.value
	console.log(generateVal.value)
}
//关键词弹窗控制
const diaShow = ref(false)
function closeDia() {
	diaShow.value = false
}
function openDia() {
	diaShow.value = true
}
//关键词列表
let keyWList = ref([])
//接收关键词
function handleKeyWord(val) {
	keyWList.value = val
}
//删除关键词
function delKeyWord(i) {
	keyWList.value.splice(i, 1)
}
</script>

<template>
	<div
		class="flex"
		style="height: 100%">
		<div
			class="flex-1 flex flex-col shadow-[1px_0_18px_#e0e0e0] dark:shadow-[1px_0_18px_#333] justify-between pb-[50px] items-center justify-center pt-[4vh] px-[60px]">
			{{ type }}
			<div class="my_box"></div>
			<div class="flex h-[62px] mt-[25px]"></div>
			<!-- 输入框部分 -->
			<!-- scale-105 transition-transform duration-200 ease-linear -->
			<div class="flex flex-col items-start w-full">
				<div class="flex">
					<div
						class="border border-[#E8ECEF] flex-col primaryRadius overflow-hidden px-[12px] mr-[15px] py-[2px] cursor-pointer mb-[12px] hover:border-[#0084ff] hover:text-[#0084ff] hover:shadow-lg shadow-blue-500/50 transition-transform duration-200 ease-linear"
						@click="openDia()">
						关键词推荐
					</div>
					<div class="flex flex-wrap">
						<div
							class="flex items-center justify-between border primaryRadius h-[28px] border-[#0084ff] text-[#0084ff] mr-[10px] px-[10px]"
							v-for="(item, i) in keyWList"
							:key="i">
							{{ item.name }}
							<SvgIcon
								icon="ep:close-bold"
								class="text-[#0084ff] ml-[4px] hover:bg-[#fff] dark: hover:bg-[#fff] rounded-[10px] cursor-pointer"
								@click="delKeyWord(i)"></SvgIcon>
						</div>
					</div>
				</div>

				<div
					class="border rounded-[4px] border-[#0084FF] h-[36px] p-[0_15px_0_8px] flex items-center justify-between cursor-pointer">
					<SvgIcon
						icon="ep:refresh"
						class="mr-[10px] text-[20px]"></SvgIcon>
					<p
						class="text-[12px]"
						@click="choose_txt">
						{{ randomText }}
					</p>
				</div>
				<div class="flex w-full flex-1 items-center mt-[10px]">
					<n-input
						class="mr-[16px] !text-[#333] w-[80%]"
						v-model:value="generateVal"
						placeholder="请输入生成文案" />
					<button
						class="w-[100px] h-[38px] rounded-[4px] text-center justify-center bg-[#0084FF] text-[#fff] text-[16px]">
						生成
					</button>
				</div>
			</div>
		</div>
		<div class="w-[360px] min-w-[360px]">
			<slider :getModel="'char'" />
		</div>
		<!-- 关键词提示 -->
		<keyWord
			:diaShow="diaShow"
			:closeDia="closeDia"
			@updateKeyWord="handleKeyWord" />
	</div>
</template>
<style scoped>
.my_box {
	aspect-ratio: 1 / 1;
	border-radius: 10px;
	box-shadow: inset 0 0 2px #4d4d4d;
	margin: 0 10px;
	position: relative;
	width: calc(100vh - 300px);
}

.my_input {
	flex: 1;
	height: 44px;
	width: 100%;
	border: 0;
	outline: none;
	border-radius: 4px;
	padding: 0 16px;
	background: rgba(255, 255, 255, 0.1);
	color: #fff;
	font-size: 14px;
	font-weight: 600;
}
</style>
