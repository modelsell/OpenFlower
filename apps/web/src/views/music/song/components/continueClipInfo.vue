<script setup lang="ts">
import {} from 'vue'
import {
	musicStateProvideKey,
	musicStateType,
	musicStateDefault,
} from '../provideKeys/provideKeys'

const musicState = inject<musicStateType>(
	musicStateProvideKey,
	musicStateDefault
)

const props = withDefaults(
	defineProps<{
		list?: Tp.MusicInfo[]
	}>(),
	{
		list: () => [],
	}
)
const continueClipInfo = computed(() => {
	const id = musicState.continueClipId
	const list = props.list
	if (!id || !list.length) return undefined
	return list.find((item) => item.sunoId === id)
})
</script>
<template>
		<div
			class="continue-track"
			v-if="continueClipInfo">
			<div class="continue-track__info">
				<img
					:src="continueClipInfo.imageUrl"
					draggable="false" />
				<div>
					<strong>{{ continueClipInfo.title }}</strong>
					<span>{{ continueClipInfo.chnCatName }}</span>
				</div>
			</div>
			<NPopconfirm @positive-click="musicState.continueClipId = undefined">
				<template #trigger>
					<button type="button" class="continue-track__remove">移除</button>
			</template>
			确认要移除吗?
		</NPopconfirm>
	</div>
</template>
<style scoped>
.continue-track { display: flex; min-height: 62px; align-items: center; justify-content: space-between; gap: 10px; margin: 4px 0 12px; padding: 8px; border: 1px solid rgba(237,207,131,.24); border-radius: 6px; background: rgba(237,207,131,.04); }
.continue-track__info { display: flex; min-width: 0; align-items: center; gap: 10px; }
.continue-track__info img { width: 44px; height: 44px; flex: 0 0 44px; border-radius: 5px; object-fit: cover; }
.continue-track__info div { display: flex; min-width: 0; flex-direction: column; gap: 3px; }
.continue-track__info strong, .continue-track__info span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.continue-track__info strong { color: #e8e8e8; font-size: 11px; }
.continue-track__info span { color: #707070; font-size: 9px; }
.continue-track__remove { padding: 6px 8px; border: 1px solid rgba(255,255,255,.08); border-radius: 5px; color: #999; background: #242424; font-size: 10px; cursor: pointer; }
.continue-track__remove:hover { color: #fff; }
</style>
