<script setup lang="ts">
const props = defineProps<{
	collapsed: boolean
	direction: 'left' | 'right'
}>()
const $emits = defineEmits(['update:collapsed'])
const handleUpdateCollapsed = () => {
	$emits('update:collapsed', !props.collapsed)
}
const collapseStyle = computed(() => {
	if (props.direction == 'left') {
		return props.collapsed ? 'right: -24px;' : 'right: -12px;'
	} else {
		return props.collapsed ? 'left: -24px;' : 'left: -12px;'
	}
})
</script>
<template>
	<div
		@click="handleUpdateCollapsed"
		class="absolute z-[100] border w-[24px] h-[50px] primaryRadius flex items-center top-[50%] translate-y-[-50%] cursor-pointer bg-[#fff] dark:bg-[#18181C] dark:border-[#353944] shadow-orange-50 right-[0px]"
		:style="collapseStyle">
		<SvgIcon
			v-if="!props.collapsed && props.direction == 'left'"
			class="text-[30px] text-[--primaryColor] hover:text-[--tertiaryColor] transition-all duration-500 ease-in-out"
			icon="tabler:chevron-left" />
		<SvgIcon
			v-if="props.collapsed && props.direction == 'left'"
			class="text-[30px] text-[--primaryColor] hover:text-[--tertiaryColor] transition-all duration-500 ease-in-out"
			icon="tabler:chevron-right" />
		<SvgIcon
			v-if="props.collapsed && props.direction == 'right'"
			class="text-[30px] text-[--primaryColor] hover:text-[--tertiaryColor] transition-all duration-500 ease-in-out"
			icon="tabler:chevron-left" />
		<SvgIcon
			v-if="!props.collapsed && props.direction == 'right'"
			class="text-[30px] text-[--primaryColor] hover:text-[--tertiaryColor] transition-all duration-500 ease-in-out"
			icon="tabler:chevron-right" />
	</div>
</template>
<style scoped></style>
