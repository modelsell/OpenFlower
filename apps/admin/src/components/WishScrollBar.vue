<script setup lang="ts">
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
// const delayEmitTouchEnd = createDoubleFn(() => {
//   $emits("touchEnd")
// }, 0.8)
// const initialValue = ref(null) // 记录初始值

// const onScroll = (e: Event) => {

//   $emits("onScroll", e)
//   const target = e.target as HTMLElement

//     if (initialValue.value === null)
//     initialValue.value = structuredClone(target.scrollHeight) // 深拷贝第一次的值

//   if (props.xScroll) {
//     const scrollDistance = target.scrollLeft + target.clientWidth + 5
//     if (scrollDistance >= target.scrollWidth) {
//       delayEmitTouchEnd()
//     }
//   } else {
//     // 滚动距离
//     const scrollDistance = target.scrollTop + target.clientHeight + 5
//     if (props.viewType) {
//       if(scrollDistance >= target.scrollHeight){
//         delayEmitTouchEnd()
//       }
//     } else {
//       if (target.scrollTop <= 0) {
//           delayEmitTouchEnd()
//         }
//     }
//   }
// }
// const ScrollRef = ref<typeof NScrollbar | null>(null)
// const divRef = ref<HTMLElement | null>(null)
// // 滚动到底部
// const scrollToBottom = () => {
//   nextTick(() => {
//     if (ScrollRef.value) {
//       ScrollRef.value.scrollTo({
//         top: divRef.value?.scrollHeight,
//         behavior: "smooth",
//       })
//     }
//   })
// }
// const scrollToBottoms = () => {
//   nextTick(() => {
//     if (ScrollRef.value) {
//       ScrollRef.value.scrollTo({
//         top: initialValue.value,
//         behavior: 'smooth',
//       })
//     }
//   })
// }
// defineExpose({
//   scrollToBottom,
//   scrollToBottoms
// })
</script>

<template>
  <div class="absolute left-0 right-0 top-0 bottom-0 overflow-auto">
    <slot></slot>
  </div>
</template>

<style scoped>
.scrollbar-content {
  * {
    white-space: nowrap;
  }
}
</style>
