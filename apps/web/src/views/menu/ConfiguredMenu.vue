<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchQueryMenuAPI } from '@/api/config'
import { useAuthStore } from '@/store'
import { resolveOpenFlowerTopNavItems, type OpenFlowerTopNavItem } from '@/layout/components/openFlowerTopNav'

const route = useRoute()
const authStore = useAuthStore()
const item = ref<OpenFlowerTopNavItem>()
const loading = ref(true)
const needsLogin = computed(() => item.value?.requiresLogin && !authStore.isLogin)
watch(() => route.params.menuId, async (id, _, onCleanup) => {
  let cancelled = false
  onCleanup(() => { cancelled = true })
  loading.value = true
  item.value = undefined
  try {
    const response = await fetchQueryMenuAPI({ menuPlatform: 2 })
    if (cancelled) return
    item.value = resolveOpenFlowerTopNavItems(response.data)
      .find(menu => menu.id === Number(id) && menu.iframeUrl && !menu.newWindow)
  } catch {
    if (!cancelled) item.value = undefined
  } finally {
    if (!cancelled) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <div class="configured-menu">
    <p v-if="loading" class="configured-menu__message">正在加载…</p>
    <div v-else-if="needsLogin" class="configured-menu__message">
      <p>请先登录后访问</p>
      <button type="button" @click="authStore.setLoginDialog(true)">登录</button>
    </div>
    <iframe v-else-if="item" :src="item.iframeUrl" :title="item.label" referrerpolicy="no-referrer" allowfullscreen />
    <p v-else class="configured-menu__message">此菜单暂不可用</p>
  </div>
</template>

<style scoped>
.configured-menu { height: 100%; }
.configured-menu iframe { display: block; width: 100%; height: 100%; border: 0; }
.configured-menu__message { padding: 64px 24px; text-align: center; }
.configured-menu__message button { margin-top: 16px; color: #edcf83; }
</style>
