<script setup lang="ts">
import { useIsDark } from '@/hooks/useIsDark'
defineProps<{
	dashed?: boolean
	color?: string
}>()
const isDark = useIsDark()
</script>

<template>
	<hr
		class="primaryRadius m-[12px] !px-0 !mx-0 border-[]"
		:class="[
			{
				'border-dashed': dashed,
			},
		]"
		:style="{
			'border-color': color || isDark ? '#1C1E24' : '#ebecf5',
		}" />
</template>

<style scoped></style>
