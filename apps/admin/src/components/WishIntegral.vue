<script setup lang="ts">
import {} from 'vue'
const selModel = defineModel('model', {
	type: String,
	default: 'mjDraw',
})
defineProps<{
	label?: string
}>()
// 'mjDraw' | 'model3' | 'model4'
</script>
<template>
	<div class="flex flex-col">
		<div class="flex items-center w-[200px]">
			<span v-if="label">
				{{ label }}
				:
			</span>
			<el-select
				v-model="selModel"
				value-key=""
				placeholder=""
				clearable
				filterable>
				<el-option
					v-for="item in [
						{ label: '艺术积分', value: 'mjDraw' },
						{ label: '普通积分', value: 'model3' },
						{ label: '高级积分', value: 'model4' },
					]"
					:key="item.value"
					:label="item.label"
					:value="item.value">
				</el-option>
			</el-select>
		</div>
		<div class="text-gray-400 intTip">默认为艺术积分扣费!</div>
	</div>
</template>
<style scoped lang="">
/*  */
</style>
