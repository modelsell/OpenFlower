<script setup lang="ts">
import {} from 'vue'
import lightDarkLogo from '@/components/lightDarkLogo.vue'
import { useAuthStore } from '@/store'
import { useRouter } from 'vue-router'
const authStore = useAuthStore()
const router = useRouter()
const globalConfig = computed(() => authStore.globalConfig)
const home = computed(() => globalConfig.value.clientHomePath || '/')
import homeBg from '@/assets/homeBg.png'
import bottomBg from '@/assets/Frame 971.png'

const onRoll = () => {
	 window.scrollBy({
		top: 800,
		behavior: 'smooth',
	});
}
</script>
<template>
	<div class="w-full bg-[#fff]" >
		<div
			class="w-full h-[900px] relative"
			:style="{
				background: `url(${homeBg}) no-repeat`,
				backgroundSize: '100% 100%',
			}">
			<!-- 固定图片 -->
			<img
				class="w-[400px] absolute top-[10%] left-[0%] z-[0]"
				src="../../assets/Group 28.png"
				alt="" />
			<img
				class="w-[400px] absolute top-[7%] right-[5%] z-[0]"
				src="../../assets/Group 29.png"
				alt="" />
			<img
				class="w-[100px] absolute top-[60%] right-[15%] z-[0]"
				src="../../assets/Group 32.png"
				alt="" />
			<div class="flex flex-col w-[80%] m-auto space-y-[15px]">
				<div class="flex flex-col pt-[15px]">
					<div class="flex justify-between items-center">
						<div class="dark:bg-[#000] bg-[#fff] rounded-[50px] p-2">
							<lightDarkLogo :h="14" />
						</div>
						<div
							class="flex items-center text-[13px] font-bold cursor-pointer"
							@click="router.push('/chat')">
							<span> 前往使用 </span>
							<SvgIcon
								class="pt-[1px] text-[15px] text-[--primaryColor]"
								icon="mingcute:arrow-right-line" />
						</div>
					</div>
				</div>
				<div
					class="flex flex-col justify-center items-center h-[800px] relative">
					<div
						class="flex flex-col justify-center items-center relative z-10 select-none text-center text-[45px] font-bold space-y-[15px] tracking-[5px]">
						<span>让创作更简单</span>
						<span>为您提供高效、专业、一体化的</span>
						<span class="text-[--primaryColor]">AI创作助手</span>
						<span class="text-[#7D828C] text-[15px] font-normal"
							>多种智能AI助手类别，多种智能AI绘画工具，自带多种隐藏小神器</span
						>
						<div class="flex flex-col pt-[60px] items-center">
							<n-button
              @click="router.push('/chat')"
								round
								type="primary"
								>立即使用</n-button
							>
						</div>
					</div>

					<div class="relative pt-[80px]">
						<div
							class="rounded-[50%] p-[10px] relative flex justify-center items-center overflow-hidden cursor-pointer hover:scale-125 transition-all duration-300 ease-in-out w-[60px] h-[60px] bg-[#fff]" @click="onRoll">
							<SvgIcon
								:style="{}"
								class="mouse absolute text-[30px] z-0"
								icon="mingcute:mouse-line" />
							<div
								class="blur-[10px] absolute w-full h-full rounded-[50%] z-100"
								:style="{
									background: `linear-gradient(to top,#FE2FFF 0%,#56F5FF 100%) no-repeat center center`,
									backgroundSize: '30% 30%',
								}"></div>
						</div>
					</div>
				</div>
			</div>
		</div>
		<div
			class="flex flex-col w-[80%] m-auto space-y-[100px] items-center justify-center">
			<!-- 对话介绍 -->
			<div class="flex flex-col items-center space-y-[45px]">
				<div
					class="flex flex-col justify-center items-center relative z-10 select-none text-center text-[45px] font-bold space-y-[15px] tracking-[5px]">
					<div class="text-center">
						<span>让创作更简单</span>
						<span class="text-[--primaryColor]">·AI智能对话</span>
					</div>
					<span class="text-[#7D828C] text-[15px] font-normal text-center"
						>生活工作的得力助手</span
					>
				</div>
				<div class="flex items-center justify-center w-full space-x-[5%]">
					<div class="flex w-[18%]">
						<img
							draggable="false"
							class=""
							src="../../assets/Group 38.png"
							alt="" />
					</div>
					<div class="flex w-[40%] relative">
						<img
							draggable="false"
							class=""
							src="../../assets/Frame 783.png"
							alt="" />


						<div class="absolute bottom-[3%] left-[50%] translate-x-[-50%]">
							<n-button
                @click="router.push('/chat')"
								round
								type="primary">
								<div class="flex items-center">
									<span>体验AI</span>
									<SvgIcon
										class="text-[25px]"
										icon="fluent:swipe-right-24-regular" />
								</div>
							</n-button>
						</div>
					</div>
					<div class="flex w-[18%]">
						<img
							draggable="false"
							class=""
							src="../../assets/Group 39.png"
							alt="" />
					</div>
				</div>
			</div>
			<!-- AI绘画 -->
			<div class="flex flex-col items-center space-y-[45px]">
				<div
					class="flex flex-col justify-center items-center relative z-10 select-none text-center text-[45px] font-bold space-y-[15px] tracking-[5px]">
					<div class="text-center">
						<span>AI视觉创作的灵感激发器</span>
						<span class="text-[--primaryColor]">·AI绘画</span>
					</div>
					<span class="text-[#7D828C] text-[15px] font-normal text-center"
						>生成场景多样化，效果表现卓越</span
					>
				</div>
				<div class="flex items-center justify-center w-full space-x-[5%]">
					<div class="flex w-[18%]">
						<img
							draggable="false"
							class=""
							src="../../assets/Group 41.png"
							alt="" />
					</div>
					<div class="flex w-[40%] relative">
						<img
							draggable="false"
							class=""
							src="../../assets/home1-1.png"
							alt="" />
						<div class="absolute bottom-[-15%] left-[50%] translate-x-[-50%]">
							<n-button
								@click="router.push('/draw')"
								round
								type="primary">
								<div class="flex items-center">
									<span>体验AI</span>
									<SvgIcon
										class="text-[25px]"
										icon="fluent:swipe-right-24-regular" />
								</div>
							</n-button>
						</div>
					</div>
					<div class="flex w-[18%]">
						<img
							draggable="false"
							class=""
							src="../../assets/Group 42.png"
							alt="" />
					</div>
				</div>
			</div>

		</div>
		<!-- 底部图片 -->
		<div
			class="w-full flex justify-center relative"
			:style="{
				background: `url(${bottomBg}) no-repeat`,
			}">
			<img
				src="../../assets/Frame 972.png"
				alt="" />
					<!-- <span @click="router.push('/chat')" class="bottom_txt absolute cursor-pointer top-[52.5%] left-[50%] translate-x-[-315%]  text-[18px]">{{globalConfig?.siteName}}</span> -->
		</div>
		<!-- 版权 -->
		<div
			class="w-full flex justify-center items-center py-4 text-xs text-[#aeaeae]">
			版权所有 © {{ globalConfig?.companyName }}
			<a
				class="ml-2 transition-all text-[#aeaeae] hover:text-[#60606d]"
				href="https://beian.miit.gov.cn"
				target="_blank"
				>{{ globalConfig?.filingNumber }}</a
			>
		</div>
	</div>
</template>
<style scoped lang="less">
//
.mouse {
	animation: topAndBottom 5s infinite;
}
@keyframes topAndBottom {
	0% {
		top: 1%;
	}
	50% {
		top: 50%;
	}
	100% {
		top: 1%;
	}
}

</style>
