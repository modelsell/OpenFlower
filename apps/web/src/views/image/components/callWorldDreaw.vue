<script setup lang="ts">
import WishScrollBar from "@/components/common/WishScrollBar.vue"
import LexiconApi from "@/api/lexicon"
import { useBasicLayout } from "@/hooks/useBasicLayout"

const { isMobile, isSmallXl } = useBasicLayout()
defineProps<{
  width?: number
}>()
const $emits = defineEmits(["update:cnKeyWords", "update:enKeyWords", "copy"])
const show = defineModel("show", {
  type: Boolean,
  default: false,
})

const cateList = ref<Tp.LexiconCate[]>([])
const activeCateId = ref(0)
const lexiconList = ref<Tp.Lexicon[]>([])

const lexiconValue = ref("")
const selLexiconList = ref<Tp.Lexicon[]>([])
const searchSelLexiconList = computed(() => {
  if (!lexiconValue.value) return selLexiconList.value
  return selLexiconList.value.filter(
    (i) =>
      i.cnKeyword.includes(lexiconValue.value) ||
      i.enKeyword.includes(lexiconValue.value)
  )
})
const totalCount = ref(0)
interface PageParams {
  page: number
  size: number
  category?: number
}
const params= ref<PageParams>({
	page: 1,
  size: 30,
})
const allWrods = async () => {
	const res = await LexiconApi.getLexiconList(params.value)
	totalCount.value = res?.data?.total

		lexiconList.value =res?.data?.list

	// console.log('allWrods', totalCount.value,lexiconList.value)
}
const goPage=(page:number)=>{
   console.log('goPage',page)
   params.value.page=page
   allWrods()
}
const pageCount=computed(()=>{
  return Math.ceil(totalCount.value/params.value.size)
})
const touchEnd = () => {
	console.log('touchEnd')

}

onMounted(async () => {
	const resp = await LexiconApi.getCateList()
	cateList.value = [
		{
			id: 0,
			name: '全部',
			createdAt: '',
			updatedAt: '',
			deletedAt: null,
			sort: 0,
			status: 0,
		},
		...resp.data,
	]
	allWrods()
})
const isSel = (item: Tp.Lexicon) => {
  return selLexiconList.value.find((i) => i.id === item.id)
}
const screenList = computed(() => {
  if (activeCateId.value === 0) {
    return lexiconList.value
  }
  return lexiconList.value.filter(
    (i) => Number(i.category) == activeCateId.value
  )
})


const chooseCate = (id: number) => {
  activeCateId.value = id
  params.value.page = 1
  if (id !== 0) {
       params.value.category = id
  } else {
       params.value.category = undefined
  }
  allWrods()
}


// 拼接选中的中英文关键词
const cnKeyWords = computed(() => {
  return selLexiconList.value.map((i) => i.cnKeyword).join(",")
})
const enKeyWords = computed(() => {
  return selLexiconList.value.map((i) => i.enKeyword).join(",")
})
const toogleItem = (item: Tp.Lexicon) => {
  const find = selLexiconList.value.find((i) => i.id === item.id)
  if (find) {
    selLexiconList.value = selLexiconList.value.filter((i) => i.id !== item.id)
  } else {
    selLexiconList.value = [...selLexiconList.value, item]
  }
}
const asyncData = (is: boolean) => {
  if (is) {
    $emits("update:cnKeyWords", cnKeyWords.value)
    $emits("update:enKeyWords", enKeyWords.value)
    // 清空
    selLexiconList.value = []
  }
  show.value = false
}

</script>

<template>
  <n-drawer
    placement="bottom"
    v-model:show="show"
    :class="['m-auto', isMobile ? 'w-full' : 'w-[80%]']"
    :height="isMobile ? '100%' : '90%'"
  >
    <n-drawer-content title="提示词库" closable>
      <div
        class="flex h-full justify-between"
        :class="[isMobile ? ' flex-col-reverse ' : '']"
      >
        <div
          class="flex flex-col h-full justify-between"
          :class="[
            isMobile ? 'w-[100%] h-[365px] overflow-hidden' : 'w-[320px]',
          ]"
        >
          <!-- 手机不渲染 -->
          <div class="flex flex-col h-[35px]" v-if="!isMobile">
            <n-input placeholder="试着搜索" v-model:value="lexiconValue">
              <template #suffix>
                <SvgIcon icon="mingcute:search-line" />
              </template>
            </n-input>
          </div>
          <div
            class="w-full relative bg-[#FBFBFB] dark:bg-[#222222] primaryRadius"
            :class="[
              isMobile
                ? 'h-[calc(365px-70px)] border mt-[70px]'
                : 'h-[calc(100%-75px)]',
            ]"
          >
            <WishScrollBar>
              <!-- <div
								v-for="(tar, i) in 100"
								:key="i">
								{{ tar }}
							</div> -->
              <div class="flex gap-4 p-3 flex-wrap">
                <div v-for="item in searchSelLexiconList" :key="item.id">
                  <n-tag closable @close="toogleItem(item)" type="primary"
                    ><n-ellipsis style="max-width: 100px">{{
                      item.enKeyword
                    }}</n-ellipsis></n-tag
                  >
                </div>
              </div>
            </WishScrollBar>
          </div>
          <!-- 手机端确认 -->
          <div class="flex h-[35px] items-center justify-center">
            <n-button class="!w-[80%]" type="primary" @click="asyncData(true)"
              >确认</n-button
            >
          </div>
        </div>
        <div
          class="flex flex-col h-full relative"
          :class="[
            isMobile
              ? 'w-[100%] h-[calc(100%-400px)] overflow-hidden'
              : 'w-[calc(100%-340px)]',
          ]"
        >
          <WishScrollBar ref="scrollRef"
							@touch-end="touchEnd">
            <div class="flex w-full flex-wrap gap-[5px] pt-[10px]">
              <div
                class="primaryRadius px-[15px] py-[5px] text-[13px] cursor-pointer border border-[#dddddd] dark:border-[#474646] whitespace-pre"
                :class="[
                  activeCateId === item.id
                    ? 'bg-[#222222] text-[#fff] dark:bg-[#fff] dark:text-[#000] '
                    : 'bg-[#fff] text-[#000] dark:bg-[#000] dark:text-[#fff]',
                ]"
                @click="chooseCate(item.id)"
                v-for="item in cateList"
                :key="item.id"
              >
                {{ item.name }}
              </div>
              <n-grid
                v-if="false"
                :x-gap="12"
                :y-gap="8"
                cols="3 s:3 m:4 l:5 xl:6 2xl:7"
                responsive="screen"
              >
                <n-grid-item
                  class="primaryRadius px-[15px] py-[5px] text-[13px] cursor-pointer border border-[#dddddd] dark:border-[#474646] whitespace-pre"
                  :class="[
                    activeCateId === item.id
                      ? 'bg-[#222222] text-[#fff] dark:bg-[#fff] dark:text-[#000] '
                      : 'bg-[#fff] text-[#000] dark:bg-[#000] dark:text-[#fff]',
                  ]"
                  @click="activeCateId = item.id"
                  v-for="item in cateList"
                  :key="item.id"
                >
                  {{ item.name }}
                </n-grid-item>
              </n-grid>
            </div>
            <div class="flex w-full pt-[15px]">
				<!-- {{screenList.length ,screenList}} -->
              <n-grid
                :x-gap="12"
                :y-gap="8"
                :cols="
                  isSmallXl
                    ? '4 s:6 m:4 l:5 xl:6 2xl:7'
                    : '6 s:6 m:4 l:5 xl:6 2xl:7'
                "
              >
                <n-grid-item
                  class="relative primaryRadius cursor-pointer overflow-hidden h-[120px]"
                  v-for="item in screenList"
                  :key="item.id"
                  @click="toogleItem(item)"
                >
                  <img class="" :src="item.image" alt="" />
                  <span
                    class="absolute bottom-0 bg-[#0000008f] w-full text-[#fff] flex justify-center items-center h-[32px] font-bold"
                    :class="[
                      isSel(item) ? 'text-[--primaryColor]' : 'text-[#fff]',
                    ]"
                  >
                    <n-ellipsis style="max-width: 100px">{{
                      item.cnKeyword
                    }}</n-ellipsis>
                  </span>
                </n-grid-item>
              </n-grid>
            </div>
          </WishScrollBar>
            <n-pagination class="flex justify-end mt-[10px]" v-model:page="params.page" :page-count="pageCount"  @update-page="goPage" :simple="isMobile" />
        </div>
        <!-- 手机端渲染 -->
        <div class="flex flex-col h-[35px]" v-if="isMobile">
          <n-input placeholder="试着搜索" v-model:value="lexiconValue">
            <template #suffix>
              <SvgIcon icon="mingcute:search-line" />
            </template>
          </n-input>
        </div>
      </div>
    </n-drawer-content>
  </n-drawer>
</template>

<style scoped></style>
