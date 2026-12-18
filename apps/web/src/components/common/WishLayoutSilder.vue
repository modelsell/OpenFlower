<script setup lang="ts">
import { useBasicLayout } from '@/hooks/useBasicLayout'
const { isSmallXl, isMobile } = useBasicLayout()
const props = defineProps<{
  width?: number
	sliderPlacement?: 'left' | 'right'
  hideSliderBtn?: boolean
  hideBorder?: boolean
  contentBgColor?: string
}>()
const isCollapse = defineModel('collapsed', {
  type: Boolean,
  default: false,
})
const position = computed(() => (isSmallXl.value ? 'absolute' : 'static'))
const sliderPlacement = computed(() => props.sliderPlacement || 'left')
onMounted(() => {
	// 只对左侧侧边栏在移动端强制折叠，右侧侧边栏保持用户控制
	if ((isMobile.value || isSmallXl.value) && props.sliderPlacement !== 'right') {
		isCollapse.value = true
	}
})
</script>

<template>
  <div class="flex h-full w-full relative z-[10]">
		<n-layout
			has-sider
			:sider-placement="sliderPlacement">
      <n-layout-sider
				v-if="sliderPlacement === 'left'"
        :position="position"
        collapse-mode="transform"
        :width="width || 340"
        :collapsed-width="0"
        :show-trigger="false"
        :collapsed="isCollapse"
				:bordered="!hideBorder"
        style="z-index: 100">
        <WishSiderBtn
          v-show="!hideSliderBtn"
          direction="left"
					v-model:collapsed="isCollapse" />
        <!-- slider插槽 -->
				<div class="h-full w-full overflow-y-auto">
					<slot name="slider"></slot>
        </div>
      </n-layout-sider>
      <!-- 默认content插槽 -->

      <n-layout-content class="h-full w-full relative">
        <!-- 遮罩 -->
				<slot
					name="content"
					class="h-full w-full"></slot>
        <div
					@click="isCollapse = !isCollapse"
          v-show="
						!isCollapse &&
						(isSmallXl || isMobile)
          "
					class="absolute w-full h-full bg-[#717375] opacity-[0.6] z-[0] top-0 filter blur-[10px] transition-all duration-300 ease-in-out"></div>
      </n-layout-content>
      <n-layout-sider
        v-if="sliderPlacement === 'right'"
        :position="position"
        collapse-mode="transform"
        :width="isMobile ? '100vw' : (width || 340)"
        :collapsed-width="0"
        :show-trigger="false"
        :bordered="!hideBorder"
				:collapsed="isCollapse"
        style="z-index: 100">
        <WishSiderBtn
          v-show="!hideSliderBtn"
          v-model:collapsed="isCollapse"
					direction="right" />
        <!-- slider插槽 -->
				<div class="h-full w-full overflow-y-auto relative z-[100]">
					<slot name="slider"></slot>
        </div>
      </n-layout-sider>
    </n-layout>
  </div>
</template>

<style scoped></style>
