<script setup lang="ts">
import { ref } from 'vue'
import useModelWidth from '@/useHooks/useModelWidth'
import WishSignIn from '@/components/common/WishSignIn.vue'
import { useGlobalStoreWithOut } from '@/store'

const globalStore = useGlobalStoreWithOut()

interface Props {
	visible: boolean
}
defineProps<Props>()
const loading = ref(false)

function handleCloseDialog() {
	loading.value = false
}

onMounted(() => {})
const modelWidth = useModelWidth(850)
</script>

<template>
	<NModal
		:show="visible"
		:style="{ width: modelWidth }"
		:on-after-leave="handleCloseDialog">
		<WishSignIn
			@close="
				() => {
					globalStore.updateSignInDialog(false)
				}
			" />
	</NModal>
</template>

<style lang="less">
.n-calendar-header__extra {
	display: none !important;
}
</style>
