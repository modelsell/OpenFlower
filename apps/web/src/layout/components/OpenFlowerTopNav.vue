<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isOpenFlowerTopNavActive, type OpenFlowerTopNavItem } from './openFlowerTopNav'
import { useAuthStore } from '@/store'
import { SvgIcon } from '@/components/common'
import { ss } from '@/utils/storage'

const props = withDefaults(defineProps<{
  mobile?: boolean
  items: OpenFlowerTopNavItem[]
}>(), {
  mobile: false,
})

const emit = defineEmits<{
  (event: 'select'): void
}>()

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const navigationClass = computed(() => props.mobile
  ? 'openflower-nav openflower-nav--mobile'
  : 'openflower-nav openflower-nav--desktop')

function isActive(item: OpenFlowerTopNavItem) {
  return isOpenFlowerTopNavActive(item, route.fullPath)
}

function selectItem(event: MouseEvent, item: OpenFlowerTopNavItem) {
  if (item.requiresLogin && !authStore.isLogin) {
    event.preventDefault()
    if (!item.newWindow) ss.set('loginRedirect', item.href)
    authStore.setLoginDialog(true)
  } else if (!item.newWindow && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
    event.preventDefault()
    void router.push(item.href)
  }
  emit('select')
}
</script>

<template>
  <nav :class="navigationClass" aria-label="本站点主导航">
    <a
      v-for="item in items"
      :key="item.id"
      :href="item.href"
      :target="item.newWindow ? '_blank' : undefined"
      :rel="item.newWindow ? 'noopener noreferrer' : undefined"
      class="openflower-nav__link"
      :class="{ 'openflower-nav__link--active': isActive(item) }"
      :aria-current="isActive(item) ? 'page' : undefined"
      @click="selectItem($event, item)"
    >
      <SvgIcon v-if="item.icon" :icon="item.icon" class="openflower-nav__icon" />
      <span>{{ item.label }}</span>
      <span v-if="item.badge" class="openflower-nav__badge" :style="{ color: item.badgeColor }">{{ item.badge }}</span>
    </a>
  </nav>
</template>

<style scoped>
.openflower-nav {
  display: flex;
}

.openflower-nav--desktop {
  align-items: center;
  gap: 2px;
  min-width: 0;
  overflow-x: auto;
}

.openflower-nav__link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  white-space: nowrap;
  color: rgb(161 161 170);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  text-decoration: none;
  transition: color 160ms ease, background-color 160ms ease;
}

.openflower-nav__icon { flex-shrink: 0; font-size: 17px; }
.openflower-nav__badge { font-size: 10px; font-weight: 650; }

.openflower-nav--desktop .openflower-nav__link {
  padding: 6px 12px;
  border-radius: 8px;
}

.openflower-nav--desktop .openflower-nav__link:hover,
.openflower-nav--desktop .openflower-nav__link:focus-visible {
  color: rgb(250 250 250);
  background: rgb(255 255 255 / 0.05);
  outline: none;
}

.openflower-nav--desktop .openflower-nav__link--active {
  color: var(--brand-accent);
  background: var(--brand-accent-soft);
}

.openflower-nav--mobile {
  flex-direction: column;
  gap: 4px;
}

.openflower-nav--mobile .openflower-nav__link {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 10px;
  color: rgb(212 212 216);
  font-size: 15px;
}

.openflower-nav--mobile .openflower-nav__link:hover,
.openflower-nav--mobile .openflower-nav__link:focus-visible {
  color: white;
  background: rgb(255 255 255 / 0.07);
  outline: none;
}

.openflower-nav--mobile .openflower-nav__link--active {
  color: var(--brand-accent);
  background: var(--brand-accent-soft);
}
</style>
