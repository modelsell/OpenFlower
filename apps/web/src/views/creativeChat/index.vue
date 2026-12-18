<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AgentWorkspace from './agent/AgentWorkspace.vue'
const route = useRoute()
const router = useRouter()

// Old bookmarks resolve to the single Agent entry without reloading the workspace.
watch(
  () => route.query.mode,
  (mode) => {
    if (mode === undefined) return
    const query = { ...route.query }
    delete query.mode
    void router.replace({ path: route.path, query, hash: route.hash })
  },
  { immediate: true },
)
</script>
<template><AgentWorkspace /></template>
