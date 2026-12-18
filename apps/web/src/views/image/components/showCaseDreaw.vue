<script setup lang="ts">
import WishScrollBar from "@/components/common/WishScrollBar.vue";
import showCaseApi from "@/api/showCase";
import { useBasicLayout } from "@/hooks/useBasicLayout";
import { useAuthStore } from "@/store";
import { useRouter } from 'vue-router'
import { json } from "stream/consumers";

const { isMobile, isSmallXl } = useBasicLayout();
defineProps<{
  width?: number;
}>();
const $emits = defineEmits(["update:cnKeyWords", "update:enKeyWords", "copy"]);
const show = defineModel("show", {
  type: Boolean,
  default: false,
});
const router = useRouter()
const cateList = ref<Tp.showCaseCate[]>([]);
const activeCateId = ref("case_system_1");
const lexiconList = ref<Tp.showCase[]>([]);

const totalCount = ref(0);
const userisMember = useAuthStore().userBalance.expirationTime;

interface PageParams {
  page: number;
  size: number;
  category_code?: string;
}
const params = ref<PageParams>({
  page: 1,
  size: 30,
});
const allshowCaseList = async () => {
  const res = await showCaseApi.getShowCaseList(params.value);
  // totalCount.value = res?.data.totalCount
  totalCount.value = res?.data?.total
  lexiconList.value = res?.data?.list;
};
const goPage = (page: number) => {
  params.value.page = page;
  allshowCaseList();
};
const pageCount = computed(() => {
  return Math.ceil(totalCount.value / params.value.size);
});
const touchEnd = () => {
  console.log("touchEnd");
};

onMounted(async () => {
  const resp = await showCaseApi.getCateList();
  cateList.value = resp.data?.list;
  params.value.category_code = activeCateId;
  allshowCaseList();
});


const chooseCate = (chooseCate : string) => {
  activeCateId.value = chooseCate;
  params.value.page = 1
  params.value.category_code = chooseCate;
  allshowCaseList();
};

const goPay = () => {
  router.push("/pay");
};
const asyncData = (enKeyWords) => {
  $emits("update:enKeyWords", enKeyWords);
  show.value = false;
};
</script>

<template>
  <n-drawer placement="bottom" v-model:show="show" :class="['m-auto', isMobile ? 'w-full' : 'w-[80%]']"
    :height="isMobile ? '100%' : '90%'">
    <n-drawer-content title="商业案例仅会员可用" closable>
      <div class="flex h-full justify-between" :class="[isMobile ? ' flex-col-reverse ' : '']">
        <div class="flex flex-col h-full relative w-full">
          <WishScrollBar ref="scrollRef" @touch-end="touchEnd">
            <div class="flex w-full flex-wrap gap-[5px] pt-[10px]">
              <div
                class="primaryRadius px-[15px] py-[5px] text-[13px] cursor-pointer border border-[#dddddd] dark:border-[#474646] whitespace-pre"
                :class="[
                  activeCateId === item.code
                    ? 'bg-[#222222] text-[#fff] dark:bg-[#fff] dark:text-[#000] '
                    : 'bg-[#fff] text-[#000] dark:bg-[#000] dark:text-[#fff]',
                ]" @click="chooseCate(item.code)" v-for="item in cateList" :key="item.code">
                {{ item.name }}
              </div>
            </div>
            <div class="flex w-full pt-[15px]">
              <!-- {{screenList.length ,screenList}} -->
              <n-grid :x-gap="12" :y-gap="8" :cols="isMobile ? 2 : 5">
                <n-grid-item class="relative primaryRadius cursor-pointer overflow-hidden" v-for="item in lexiconList"
                  :key="item.category_code">
                  <NImage class="" :src="item.image_url" alt="" />
                  <span>
                    <button v-if="userisMember" @click="asyncData(item.description_en)"
                      class="absolute cursor-pointer right-2 top-2 px-2 h-[32px] bg-[#0000008f] text-[#fff] rounded flex justify-center items-center">
                      使用
                    </button>
                    <button v-else @click="goPay()"
                      class="absolute cursor-pointer right-2 top-2 px-2 h-[32px] bg-[#0000008f] text-[#fff] rounded flex justify-center items-center">
                      <span>
                        <SvgIcon class="inline pr-1 text-[20px]" icon="mingcute:vip-1-line" />会员专享
                      </span>
                    </button>
                  </span>
                  <span
                    class="absolute bottom-0 bg-[#0000008f] w-full text-[#fff] flex justify-center items-center h-[32px] font-bold">
                    <n-ellipsis style="max-width: 100px">{{
                      item.description_cn
                      }}</n-ellipsis>
                  </span>
                </n-grid-item>
              </n-grid>
            </div>
          </WishScrollBar>
          <n-pagination class="flex justify-end mt-[10px]" v-model:page="params.page" :page-count="pageCount"
            @update-page="goPage" :simple="isMobile" />
        </div>
      </div>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped></style>
