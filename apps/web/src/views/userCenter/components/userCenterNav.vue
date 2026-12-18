<script setup lang="ts">
const $emits = defineEmits(['update:activeMenu'])
const clearMenu = () => {
	$emits('update:activeMenu')
}
defineProps<{
	title?: string
}>()
</script>
<template>
	<div class="flex justify-between items-center pb-2">
		<div
			@click="clearMenu"
			class="cursor-pointer">
			<SvgIcon
				class="text-[25px]"
				icon="tabler:chevron-left" />
		</div>
		<div class="font-bold text-[18px]">{{ title }}</div>
		<div>&nbsp;</div>
	</div>
</template>

<style scoped></style>
