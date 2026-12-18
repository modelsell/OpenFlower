<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { t } from '@/locales'
import { NTag, NInput, NPopover, NSpin } from 'naive-ui'
import { fetchCanvasTags, fetchCanvasTagsSearch } from '@/api/canvasProject'

interface Tag {
  id: number
  name: string
  group?: string
}

const props = defineProps<{
  modelValue: string[]
  category?: string
  placeholder?: string
  maxTags?: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
  (e: 'update:category', value: string): void
}>()

const inputValue = ref('')
const showSuggestions = ref(false)
const loading = ref(false)
const hotTags = ref<Tag[]>([])
const searchResults = ref<Tag[]>([])

// 分类选项
const categories = computed<Array<{ key: string; label: string }>>(() => [
  { key: 'video', label: t('canvas.categories.video') },
  { key: 'image', label: t('canvas.categories.image') },
  { key: 'text', label: t('canvas.categories.text') },
  { key: 'music', label: t('canvas.categories.music') },
  { key: 'workflow', label: t('canvas.categories.workflow') },
])

const selectedCategory = computed({
  get: () => props.category || '',
  set: (v) => emit('update:category', v),
})

const selectedTags = computed({
  get: () => props.modelValue || [],
  set: (v) => emit('update:modelValue', v),
})

// 显示的标签建议
const suggestions = computed(() => {
  if (inputValue.value.trim()) {
    return searchResults.value
  }
  return hotTags.value
})

// 加载热门标签
async function loadHotTags() {
  try {
    const res = await fetchCanvasTags<{ rows: Tag[] }>()
    hotTags.value = res.data?.rows || []
  } catch {
    hotTags.value = []
  }
}

// 搜索标签
async function searchTags() {
  const q = inputValue.value.trim()
  if (!q) {
    searchResults.value = []
    return
  }
  loading.value = true
  try {
    const res = await fetchCanvasTagsSearch<{ rows: Tag[] }>(q)
    searchResults.value = res.data?.rows || []
  } catch {
    searchResults.value = []
  } finally {
    loading.value = false
  }
}

function onInputBlur() {
  setTimeout(() => { showSuggestions.value = false }, 200)
}

// 选择标签
function selectTag(tag: Tag | string) {
  const tagName = typeof tag === 'string' ? tag : tag.name
  if (selectedTags.value.includes(tagName)) return
  if (props.maxTags && selectedTags.value.length >= props.maxTags) return
  selectedTags.value = [...selectedTags.value, tagName]
  inputValue.value = ''
  showSuggestions.value = false
}

// 移除标签
function removeTag(tagName: string) {
  selectedTags.value = selectedTags.value.filter((t) => t !== tagName)
}

// 回车添加自定义标签
function onInputEnter() {
  const val = inputValue.value.trim()
  if (val && !selectedTags.value.includes(val)) {
    selectTag(val)
  }
}

// 监听输入变化
let searchTimer: any = null
watch(inputValue, (val) => {
  clearTimeout(searchTimer)
  if (val.trim()) {
    searchTimer = setTimeout(searchTags, 300)
  } else {
    searchResults.value = []
  }
})

onMounted(() => {
  loadHotTags()
})
</script>

<template>
  <div class="tag-select">
    <!-- 分类选择 -->
    <div class="mb-3">
      <div class="text-xs text-gray-500 mb-2">分类</div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="cat in categories"
          :key="cat.key"
          class="px-3 py-1.5 text-xs rounded-full border transition-all"
          :class="selectedCategory === cat.key
            ? 'bg-[#edcf83] text-black border-[#edcf83]'
            : 'bg-transparent text-gray-400 border-gray-600 hover:border-gray-400'"
          @click="selectedCategory = cat.key"
        >
          {{ cat.label }}
        </button>
      </div>
    </div>

    <!-- 已选标签 -->
    <div class="mb-3">
      <div class="text-xs text-gray-500 mb-2">标签</div>
      <div class="flex flex-wrap gap-2 min-h-[32px]">
        <NTag
          v-for="tag in selectedTags"
          :key="tag"
          closable
          size="small"
          type="info"
          @close="removeTag(tag)"
        >
          {{ tag }}
        </NTag>
        <span v-if="selectedTags.length === 0" class="text-xs text-gray-500">暂无标签</span>
      </div>
    </div>

    <!-- 输入框 -->
    <NPopover
      :show="showSuggestions && suggestions.length > 0"
      trigger="manual"
      placement="bottom-start"
      :width="280"
    >
      <template #trigger>
        <NInput
          v-model:value="inputValue"
          :placeholder="placeholder || '输入标签或选择热门标签'"
          size="small"
          clearable
          @focus="showSuggestions = true"
          @blur="onInputBlur"
          @keydown.enter.prevent="onInputEnter"
        />
      </template>
      <div class="max-h-48 overflow-y-auto">
        <div v-if="loading" class="flex justify-center py-4">
          <NSpin size="small" />
        </div>
        <div v-else class="py-1">
          <div
            v-for="tag in suggestions"
            :key="tag.id"
            class="px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
            :class="selectedTags.includes(tag.name) ? 'opacity-50' : ''"
            @mousedown.prevent="selectTag(tag)"
          >
            <span>{{ tag.name }}</span>
            <span v-if="tag.group" class="ml-2 text-xs text-gray-400">{{ tag.group }}</span>
          </div>
        </div>
      </div>
    </NPopover>

    <!-- 热门标签快选 -->
    <div v-if="hotTags.length > 0" class="mt-3">
      <div class="text-xs text-gray-500 mb-2">热门标签</div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="tag in hotTags.slice(0, 8)"
          :key="tag.id"
          class="px-2 py-1 text-xs rounded-full border border-gray-600 text-gray-400 hover:border-[#edcf83] hover:text-[#edcf83] transition-all"
          :class="selectedTags.includes(tag.name) ? 'opacity-50 cursor-not-allowed' : ''"
          :disabled="selectedTags.includes(tag.name)"
          @click="selectTag(tag)"
        >
          {{ tag.name }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tag-select {
  @apply text-sm;
}
</style>
