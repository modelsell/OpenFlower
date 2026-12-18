<script setup lang="ts">
import { MenuType } from '../index.vue'
defineProps<{
	showBg?: boolean
	activeMenu: MenuType
	menuList: {
		key: MenuType
		title: string
		icon: string
	}[]
}>()

const $emits = defineEmits(['changeMenu'])
const changeMenu = (menu: MenuType) => {
	$emits('changeMenu', menu)
}
</script>
<template>
	<div
		class="flex flex-col font-bold gap-4 justify-center items-center text-[12px]">
		<div
			class="flex primaryRadius gap-[5px] items-center cursor-pointer transition-all ease-linear duration-500 hover:bg-[--buttonTeritaryColor] dark:hover:bg-[--lightColor] px-[15px] py-[8px] w-[100%]"
			:class="
				activeMenu === menu.key
					? showBg
						? 'bg-[--buttonTeritaryColor] dark:bg-[--lightColor] text-[--primaryColor] dark:text-[#fff]'
						: ''
					: showBg
					? 'bg-white dark:bg-[transparent]'
					: ''
			"
			@click="changeMenu(menu.key)"
			v-for="menu in menuList"
			:key="menu.key">
			<SvgIcon :icon="menu.icon" />
			<span>{{ menu.title }}</span>
		</div>

	</div>

</template>

<style scoped></style>
