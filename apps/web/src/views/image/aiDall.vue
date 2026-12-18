<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useMessage, NButton, NSelect, NInput } from 'naive-ui'
import { drawReImg, gptFetch, mlog, upImg } from '@/api'
import { homeStore } from '@/store'
import { SvgIcon } from '@/components/common'
import HotToast from './components/HotToast.vue'
import WishGetBase64Imgs from '@/components/common/WishGetBase64Imgs.vue'
import drawBtns from './components/drawBtns.vue'
defineProps<{
	mjDrawConfig: Tp.mjDrawConfig
}>()
const ms = useMessage()
const config = ref({
	model: [
		{ label: 'DALL·E 3', value: 'dall-e-3' },
		{ label: 'DALL·E 2', value: 'dall-e-2' },
	],
})
const st = ref({ isGo: false })
const f = ref({ size: '1024x1024', prompt: '', model: 'dall-e-3', n: 1 })
const isDisabled = computed(() => {
	if (st.value.isGo) return true
	if (f.value.prompt.trim() == '') return true
	return false
})
const create = async () => {
	// const d= await gptFetch('/v1/embeddings',{
	// "input":  f.value.prompt,
	// "model": "text-embedding-ada-002"
	// });
	// mlog('test',d );
	//return ;
	let obj = {
		action: 'gpt.dall-e-3',
		data: f.value,
	}
	homeStore.setMyData({ act: 'draw', actData: obj })
	st.value.isGo = true
}
watch(
	() => homeStore.myData.act,
	(n) => {
		if (n == 'dallReload') {
			st.value.isGo = false
			f.value.prompt = ''
		}
		if (n == 'updateChat') st.value.isGo = false
	}
)

const dimensionsList = computed(() => {
	if (f.value.model == 'dall-e-2') {
		return [
			{
				label: '1024px*1024px',
				value: '1024x1024',
			},
			{
				label: '512px*512px',
				value: '512x512',
			},
			{
				label: '258px*258px',
				value: '256x256',
			},
		]
	}
	return [
		{
			label: '1024px*1024px',
			value: '1024x1024',
		},
		{
			label: '1792px*1024px',
			value: '1792x1024',
		},
		{
			label: '1024px*1792px',
			value: '1024x1792',
		},
	]
})
watch(
	() => f.value.model,
	(n) => {
		f.value.size = '1024x1024'
	}
)
const base64List = ref<string[]>([])
const $emit = defineEmits(['drawCreate'])
const createImg = async (type: Tp.speedType) => {
	if (base64List.value.length < 1) return ms.warning('最少一张图片!')
	const data = {
		type,
		base64: base64List.value[0],
		operation: 'describe',
		model:"MJ"
	}
	const resp = await drawReImg(data)
	console.log('aiBlend.vue createImg resp:', resp)
	$emit('drawCreate', data)
	ms.success('操作成功!')
}
</script>
<template>
	<div class="flex flex-col space-y-[15px]">
		<HotToast :msg="mjDrawConfig.dellDrawNoticeInfo" />
		<div>
			<div class="flex justify-between py-2 font-[600]">
				<div>解析图片</div>
				<div></div>
			</div>
			<WishGetBase64Imgs
				v-model:base64-list="base64List"
				:max="1" />
		</div>
		<drawBtns
			relax-name="常规解析"
			:relax-price="mjDrawConfig.relaxSpellParsingMjPrice"
			fast-name="快速解析"
			:fast-price="mjDrawConfig.fastSpellParsingMjPrice"
			@create-img="createImg" />

		<ul class="text-[12px] text-[#7B7D80] flex flex-col gap-1">
			<div class="text-[black] font-bold text-[14px] dark:text-[#fff]">
				使用说明：
			</div>
			<li>- 图像解析根据您上传的图片，解读出相关的提示词</li>
			<li>- 提示词可用于重新绘制图像 - 只能上传 jpg/png 文件</li>
			<li>- 图片大小不可超过10MB</li>
		</ul>
	</div>
</template>
