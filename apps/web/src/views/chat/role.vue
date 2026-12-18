<script setup lang="ts">
import Sider from './components/sider/index.vue'
import Role from './roleRepository/index.vue'
import WishLayoutSilder from '@/components/common/WishLayoutSilder.vue'
</script>

<template>
	<div class="h-full dark:bg-[#24272e] transition-all">
		<WishLayoutSilder :width="300">
			<template #slider> <Sider /></template>
			<template #content> <Role /></template>
		</WishLayoutSilder>
	</div>
</template>
