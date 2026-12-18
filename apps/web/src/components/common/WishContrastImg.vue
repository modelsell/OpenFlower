<script setup lang="ts">
import useContrastImg from '@/hooks/useContrastImg'
import { sliderNumProvideKey } from '@/views/imgActions/provideKeys'
withDefaults(
	defineProps<{
		beforeImg?: string | null
		afterImg?: string | null
	}>(),
	{}
)

const box = ref<HTMLElement>()

const sliderNum = inject(sliderNumProvideKey)
onMounted(() => {
	if (box.value) {
		const ContrastImg = new useContrastImg(box.value)
		watch(
			() => sliderNum?.value,
			() => {
				ContrastImg.reset()
			}
		)
	}
})
</script>
<template>
	<div class="mainSection">
		<div
			ref="box"
			class="bal-container">
			<div
				class="bal-after"
				v-if="afterImg">
				<img :src="afterImg" />
				<div class="bal-afterPosition afterLabel">修复前</div>
			</div>
			<div
				class="bal-before"
				v-if="beforeImg">
				<div class="bal-before-inset">
					<img :src="beforeImg" />
					<div class="bal-beforePosition beforeLabel">修复后</div>
				</div>
			</div>
			<div
				class="bal-handle"
				v-if="afterImg && beforeImg">
				<span class="handle-left-arrow"></span>
				<span class="handle-right-arrow"></span>
			</div>
		</div>
	</div>
</template>
<style>
.beforeLabel,
.afterLabel,
.bal-handle {
	opacity: 0;
	transition: opacity 0.3s;
}
.mainSection {
	width: 100%;
	height: 100%;
	display: flex;
	justify-content: center;
	align-content: center;
	&:hover {
		.beforeLabel,
		.afterLabel,
		.bal-handle {
			opacity: 1;
		}
	}
}
/* Before After Container */
.bal-container {
	width: 100%;
	height: 100%;
	position: relative;
	cursor: grab;
	overflow: hidden;
	font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}
.bal-after {
	display: block;
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	width: 100%;
	height: 100%;
	overflow: hidden;
}
.bal-before {
	display: block;
	position: absolute;
	top: 0;
	bottom: 0;
	left: 0;
	width: 100%;
	height: 100%;
	z-index: 15;
	overflow: hidden;
	z-index: 0;
}
.bal-before-inset {
	position: absolute;
	top: 0;
	bottom: 0;
	left: 0;
}
.bal-after img,
.bal-before img {
	object-fit: cover;
	position: absolute;
	width: 100%;
	height: 100%;
	object-position: 50% 50%;
	top: 0;
	bottom: 0;
	left: 0;
	-webkit-user-select: none;
	-khtml-user-select: none;
	-moz-user-select: none;
	-o-user-select: none;
	user-select: none;
}
.bal-beforePosition {
	background: #121212;
	color: #fff;
	left: 0;
	pointer-events: none;
	border-radius: 0.2rem;
	padding: 2px 10px;
}
.bal-afterPosition {
	background: #121212;
	color: #fff;
	right: 0;
	pointer-events: none;
	border-radius: 0.2rem;
	padding: 2px 10px;
}
.beforeLabel {
	position: absolute;
	top: 0;
	margin: 1rem;
	font-size: 1em;

	-webkit-user-select: none;
	-khtml-user-select: none;
	-moz-user-select: none;
	-o-user-select: none;
	user-select: none;
}
.afterLabel {
	position: absolute;
	top: 0;
	margin: 1rem;
	font-size: 1em;
	-webkit-user-select: none;
	-khtml-user-select: none;
	-moz-user-select: none;
	-o-user-select: none;
	user-select: none;
}
/* handle and arrow */
.bal-handle {
	height: 41px;
	width: 41px;
	position: absolute;
	left: 50%;
	top: 50%;
	margin-left: -20px;
	margin-top: -21px;
	border: 2px solid #fff;
	border-radius: 50%;
	z-index: 20;
	pointer-events: none;
	box-shadow: 0 0 10px rgb(12, 12, 12);
}
.handle-left-arrow,
.handle-right-arrow {
	width: 0;
	height: 0;
	border: 6px inset transparent;
	position: absolute;
	top: 50%;
	margin-top: -6px;
}
.handle-left-arrow {
	border-right: 6px solid #fff;
	left: 50%;
	margin-left: -17px;
}
.handle-right-arrow {
	border-left: 6px solid #fff;
	right: 50%;
	margin-right: -17px;
}
.bal-handle::before {
	bottom: 50%;
	margin-bottom: 20px;
	box-shadow: 0 0 10px rgb(12, 12, 12);
}
.bal-handle::after {
	top: 50%;
	margin-top: 20.5px;
	box-shadow: 0 0 5px rgb(12, 12, 12);
}
.bal-handle::before,
.bal-handle::after {
	content: ' ';
	display: block;
	width: 2px;
	background: #fff;
	height: 9999px;
	position: absolute;
	left: 50%;
	margin-left: -1.5px;
}
</style>
