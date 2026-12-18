<script setup lang="ts">
import PayModal from './PayModal.vue'

defineProps<{ visible: boolean }>()
</script>

<template>
	<PayModal :show="visible" />
</template>
