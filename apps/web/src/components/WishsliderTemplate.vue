<script setup lang="ts">
import {} from "vue"
import { useRouter } from "vue-router"
import HotToast from "@/views/image/components/HotToast.vue"
withDefaults(
  defineProps<{
    isShow?: boolean
    name?: string
    text?: string
    loading?:boolean
    hostMsg?: string
    img?: string
    hideHostMsg?: boolean
  }>(),
  {}
)
const router = useRouter()
const $emits = defineEmits<{
  (e: "createTask"): () => void
}>()
</script>
<template>
  <WishSliderLayout botBoxH="60">
    <template #scrollContent>
      <div
        v-if="isShow"
        class="flex bg-[#F5F6F8] dark:bg-[#353944] primaryRadius justify-between p-3 cursor-pointer"
        @click="router.push('/image')"
      >
        <div class="flex items-center font-bold space-x-[5px]">
          <SvgIcon class="text-[16px]" icon="mingcute:left-line" />
          <span>{{ name }}</span>
        </div>
        <img class="w-[65px]" :src="img" alt="" />
      </div>
      <HotToast v-if="hostMsg" :msg="hostMsg" />
      <slot name="default" />
    </template>
    <template #botContent>
      <div class="flex flex-col w-full h-full justify-center items-center">
        <n-button
          @click="$emits('createTask')"
          class="!w-[80%]"
          type="primary"
          :loading="loading"
          >{{ text }}</n-button
        >
        <!-- <div class=" bottom-3 mt-3 w-full flex justify-center items-center">
					<Copyright/>
				</div> -->
      </div>
    </template>
  </WishSliderLayout>
</template>
<style scoped lang="less">
//
</style>
