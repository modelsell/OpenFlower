<script setup lang='ts'>
import { computed, ref } from 'vue'
import { NModal, NTabPane, NTabs } from 'naive-ui'
import General from './General.vue'
import Personal from './Personal.vue'
import Modelsell from './Modelsell.vue'
import CustomChatApi from './CustomChatApi.vue'
import { SvgIcon } from '@/components/common'

interface Props {
  visible: boolean
}

interface Emit {
  (e: 'update:visible', visible: boolean): void
}

const props = defineProps<Props>()

const emit = defineEmits<Emit>()

const active = ref('personalInfo')

const show = computed({
  get() {
    return props.visible
  },
  set(visible: boolean) {
    emit('update:visible', visible)
  },
})
</script>

<template>
  <NModal v-model:show="show" title="个人中心" :auto-focus="false" preset="card" style="width: 95%; max-width: 640px">
    <div>
      <NTabs v-model:value="active" type="line" animated>
        <NTabPane name="personalInfo" tab="personalInfo">
          <template #tab>
            <SvgIcon class="text-lg" icon="ri:file-user-line" />
            <span class="ml-2">{{ $t('setting.personalInfo') }}</span>
          </template>
          <Personal />
        </NTabPane>
        <NTabPane name="General" tab="General">
          <template #tab>
            <SvgIcon class="text-lg" icon="ri:list-settings-line" />
            <span class="ml-2">{{ $t('setting.general') }}</span>
          </template>
          <div class="min-h-[100px]">
            <General />
          </div>
        </NTabPane>
        <NTabPane name="Modelsell" tab="模型配置">
          <template #tab>
            <SvgIcon class="text-lg" icon="ri:key-2-line" />
            <span class="ml-2">模型配置</span>
          </template>
          <Modelsell />
        </NTabPane>
        <NTabPane name="CustomChatApi" tab="CustomChatApi">
          <template #tab>
            <SvgIcon class="text-lg" icon="ri:links-line" />
            <span class="ml-2">自定义 API</span>
          </template>
          <CustomChatApi />
        </NTabPane>
        <!-- <NTabPane name="Advanced" tab="Advanced">
          <template #tab>
            <SvgIcon class="text-lg" icon="ri:equalizer-line" />
            <span class="ml-2">{{ $t('setting.advanced') }}</span>
          </template>
          <div class="min-h-[100px]">
            <Advanced />
          </div>
        </NTabPane> -->
      </NTabs>
    </div>
  </NModal>
</template>
