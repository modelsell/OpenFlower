<script setup lang="ts">
import { computed } from "vue";
import defaultImg from "@/assets/music/0.png";
const props = defineProps<{
	info?: Tp.MusicInfo;
	w?: number;
	h?: number;
	top?: number;
}>();
const WAndH = computed(() => {
	return {
		h: props.h || 300,
		w: props.w || 300,
	};
});
const boxStyle = computed(() => {
	const { h, w } = WAndH.value;
	return {
		width: `${w}px`,
		height: `${h}px`,
	};
});
const imgStyle = computed(() => {
	const { h, w } = WAndH.value;
	return {
		width: `${w - 20}px`,
		height: `${h - 10}px`,
	};
});
const coverStyle = computed(() => {
	const { h, w } = WAndH.value;
	return {
		width: `${w - 240}px`,
		height: `${h - 240}px`,
		top: `${w - 240}px`,
	};
});
</script>

<template>
	<div class="relative top-[0]" v-if="info" :style="boxStyle">
		<img
			draggable="false"
			class="absolute z-[10] left-[50%] translate-x-[-50%]"
			:style="imgStyle"
			src="../../../assets/Subtract.png"
			alt=""
		/>
		<img
			draggable="false"
			:style="coverStyle"
			class="absolute left-[50%] translate-x-[-50%]"
			:src="info.imageUrl || defaultImg"
			alt=""
		/>
	</div>
</template>

<style scoped></style>
