<script setup lang="ts">
import lightDarkLogo from '@/components/lightDarkLogo.vue'
import { SvgIcon } from '@/components/common'
import { t } from '@/locales'

const props = defineProps<{
  title: string
  editing: boolean
  projectId: number | null
  projectName: string
}>()

const emit = defineEmits<{
  (e: 'update:title', value: string): void
  (e: 'start-edit'): void
  (e: 'commit-edit', event: FocusEvent): void
  (e: 'open-history'): void
  (e: 'go-projects'): void
  (e: 'go-project'): void
}>()
</script>

<template>
  <div class="absolute top-3 left-3 z-[10001] pointer-events-auto flex items-center gap-2">
    <!-- Logo: 返回项目列表 -->
    <lightDarkLogo :h="28" class="cursor-pointer flex-shrink-0" @click="emit('go-projects')" />

    <!-- 面包屑导航 -->
    <div class="breadcrumb-nav flex items-center gap-1 ml-1">
      <!-- 项目名称（如果有） -->
      <template v-if="props.projectId && props.projectName">
        <span class="breadcrumb-separator text-gray-400">/</span>
        <n-tooltip trigger="hover" placement="bottom">
          <template #trigger>
            <span
              class="breadcrumb-item project-name cursor-pointer hover:text-primary transition-colors"
              @click="emit('go-project')"
            >
              <SvgIcon icon="mdi:folder-outline" class="inline-block mr-1 text-sm" />
              {{ props.projectName }}
            </span>
          </template>
          {{ t('canvas.leftToolbar.backToProject') || '返回项目' }}
        </n-tooltip>
      </template>

      <!-- 分隔符 + 画布名称 -->
      <span class="breadcrumb-separator text-gray-400">/</span>
      <n-button-group size="tiny">
        <template v-if="props.editing">
          <n-input
            size="tiny"
            :value="props.title"
            @update:value="(v:string)=>emit('update:title', v)"
            @blur="(e: FocusEvent)=>emit('commit-edit', e)"
          />
        </template>
        <template v-else>
          <n-button tertiary @click="emit('start-edit')">{{ props.title }}</n-button>
        </template>
        <n-tooltip display-directive="show" trigger="hover" placement="bottom">
          <template #trigger>
            <n-button tertiary @click="emit('open-history')">
              <SvgIcon icon="mdi:history" />
            </n-button>
          </template>
          {{ t('canvas.leftToolbar.viewHistory') }}
        </n-tooltip>
      </n-button-group>
    </div>
  </div>
</template>

<style scoped>
.breadcrumb-nav {
  font-size: 14px;
  line-height: 1;
}

.breadcrumb-separator {
  font-size: 14px;
  user-select: none;
}

.breadcrumb-item {
  font-size: 13px;
  padding: 4px 8px;
  border-radius: 4px;
  white-space: nowrap;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: inline-flex;
  align-items: center;
}

.breadcrumb-item.project-name:hover {
  background-color: rgba(99, 102, 241, 0.1);
}
</style>
