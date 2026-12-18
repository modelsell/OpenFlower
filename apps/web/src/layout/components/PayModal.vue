<script setup lang="ts">
const $emit = defineEmits(["update:show"])
import { fetchGetPackageAPI } from "@/api/crami"
import payCard from "@/views/pay/payCard.vue"
import useModelWidth from "@/useHooks/useModelWidth"

const show = defineModel("show", {
  type: Boolean,
  default: false,
})
watchEffect(() => {
  if (show.value) {
    queryPkg()
  }
})

const packageList = ref<any[]>([])
async function queryPkg() {
  try {
    packageList.value = [
      ...(
        await fetchGetPackageAPI<any>({
          status: 1,
          type: 1,
          size: 30,
        })
      ).data.rows,
      ...(
        await fetchGetPackageAPI<any>({
          status: 1,
          type: -1,
          size: 30,
        })
      ).data.rows,
    ]
  } catch (error) {}
}
const changeShow = (val: boolean) => {
  show.value = val
  $emit("update:show", val)
}

const modelWidth = useModelWidth(1250)
</script>

<template>
  <NModal
    v-model:show="show"
    title="购买套餐"
    :style="[
      {
        width: modelWidth,
      },
    ]"
    :on-update:show="changeShow"
    preset="dialog"
  >
    <div class="flex w-full h-full relative">
      <n-scrollbar class="absolute left-0 right-0 top-0 bottom-0" x-scrollable>
        <div class="flex gap-2" style="white-space: nowrap; padding: 12px">
          <payCard :package-list="packageList" extendClass="w-[300px]" />
        </div>
      </n-scrollbar>
    </div>
  </NModal>
</template>
