<script setup lang="ts">
import type { ButtonProps } from 'naive-ui'

withDefaults(
	defineProps<{
		icon?: string
		textClass?: string
		iconClass?: string
		secondary?: boolean
		type?: ButtonProps['type']
		bold?: boolean
		text?: boolean
		round?: boolean
	}>(),
	{
		icon: 'tabler:heart',
		bold: false,
		text: true,
	}
)
</script>
<template>
	<n-button
		:round="round"
		:secondary="secondary"
		:type="type">
		<div class="flex items-center space-x-[5px]">
			<SvgIcon
				:class="iconClass || 'text-[16px]'"
				class=""
				:icon="icon" />
			<span
				:class="[textClass, bold && 'font-bold']"
				v-if="text">
				<slot>❤</slot>
			</span>
		</div>
	</n-button>
</template>
<style scoped lang="less">
//
</style>
