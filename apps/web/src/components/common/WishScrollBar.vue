<script setup lang="ts">
import { createDoubleFn } from "@/utils/wishCommon"
import { useIsDark } from "@/hooks/useIsDark"
import { NScrollbar } from "naive-ui"
const isDark = useIsDark()
const props = defineProps<{
  xScroll?: boolean
  hideBg?: boolean
  bgColor?: string
  darkBgColor?: string
  scrollH?: string | number
  viewType?: boolean
}>()
const $emits = defineEmits([
  // 触底
  "touchEnd",
  "onScroll",
])
// 延时触发
const delayEmitTouchEnd = createDoubleFn(() => {
  $emits("touchEnd")
}, 0.8)
const onScroll = (e: Event) => {
  $emits("onScroll", e)
  const target = e.target as HTMLElement
  if (props.xScroll) {
    const scrollDistance = target.scrollLeft + target.clientWidth + 5
    if (scrollDistance >= target.scrollWidth) {
      delayEmitTouchEnd()
    }
  } else {
    // 滚动距离
    const scrollDistance = target.scrollTop + target.clientHeight + 5
      if(scrollDistance >= target.scrollHeight){
        delayEmitTouchEnd()
      }
  }
}
const ScrollRef = ref<typeof NScrollbar | null>(null)
const divRef = ref<HTMLElement | null>(null)
// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (ScrollRef.value) {
      ScrollRef.value.scrollTo({
        top: divRef.value?.scrollHeight,
        behavior: 'smooth',
      })
    }
  })
}
defineExpose({
  scrollToBottom,
})
</script>

<template>
  <n-scrollbar
    ref="ScrollRef"
    :x-scrollable="xScroll"
    class="absolute left-0 right-0 bottom-0 top-0 primaryRadius "

    :style="{
      '!background-color': hideBg
        ? 'transparent'
        : isDark
        ? darkBgColor || '#353944 '
        : bgColor || '#F7F7FA',
      height: scrollH || '100%',
    }"
    :on-scroll="onScroll"
  >
    <div
      class="scrollbar-content"

      ref="divRef"
      :style="{
        width: '100%',
        height: '100%',
      }"
    >
      <slot></slot>
    </div>
  </n-scrollbar>
</template>

<style scoped>
.scrollbar-content {
  * {
    white-space: nowrap;
  }
}
</style>
