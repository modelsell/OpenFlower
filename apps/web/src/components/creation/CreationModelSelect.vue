<script setup lang="ts">
import { computed, h } from 'vue'
import { NTooltip, type SelectRenderLabel, type SelectRenderOption } from 'naive-ui'
import { resolveLobeIconUrl } from '@/utils/lobeIcon'
import { t } from '@/locales'
import ModelsellSupplierSelect from './ModelsellSupplierSelect.vue'

export interface CreationModelOption {
  label: string
  value: string | number
  description?: string
  icon?: string
  provider?: string
  disabled?: boolean
  supplierModel?: string
}

const props = withDefaults(defineProps<{
  modelValue: string | number | null
  options: CreationModelOption[]
  placeholder?: string
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: string | number): void
}>()

const iconUrl = (icon: unknown) => resolveLobeIconUrl(String(icon || ''))
const pricingUrl = (model: unknown) => `https://www.modelsell.com/pricing/${encodeURIComponent(String(model || '').trim())}`
const placeholder = computed(() => props.placeholder || t('creation.modelSelect.placeholder'))
const supplierModel = computed(() => props.options.find(option => option.value === props.modelValue)?.supplierModel ?? props.modelValue)

const renderModelLabel: SelectRenderLabel = option => h(
  'span',
  { class: 'creation-model-select__label' },
  [
    iconUrl(option.icon) ? h('img', { src: iconUrl(option.icon), alt: '', loading: 'lazy' }) : null,
    h('span', String(option.label || '')),
  ],
)

const renderModelOption: SelectRenderOption = ({ node, option }) => h(
  NTooltip,
  { placement: 'right', trigger: 'hover', showArrow: false },
  {
    trigger: () => node,
    default: () => h('div', { class: 'creation-model-select__tooltip' }, [
      h('div', { class: 'creation-model-select__tooltip-heading' }, [
        iconUrl(option.icon) ? h('img', { src: iconUrl(option.icon), alt: '' }) : null,
        h('strong', String(option.label || '')),
      ]),
      h('p', String(option.description || t('creation.modelSelect.noDescription'))),
      h('span', { class: 'creation-model-select__tooltip-provider' }, String(option.provider || t('creation.modelSelect.genericProvider'))),
      h('div', { class: 'creation-model-select__tooltip-pricing' }, [
        h('a', {
          href: pricingUrl(option.value),
          target: '_blank',
          rel: 'noopener noreferrer',
          onClick: (event: MouseEvent) => event.stopPropagation(),
        }, t('creation.modelSelect.viewPricing')),
      ]),
    ]),
  },
)
</script>

<template>
  <div class="creation-model-field">
    <n-select
      :value="props.modelValue"
      :options="props.options"
      :disabled="props.disabled"
      :placeholder="placeholder"
      :render-label="renderModelLabel"
      :render-option="renderModelOption"
      filterable
      @update:value="value => emit('update:modelValue', value)"
    />
    <ModelsellSupplierSelect :model="supplierModel" :disabled="props.disabled" />
  </div>
</template>

<style scoped>
.creation-model-field { width: 100%; min-width: 0; }
:global(.creation-model-select__label) { display: inline-flex; min-width: 0; align-items: center; gap: 8px; }
:global(.creation-model-select__label img) { width: 18px; height: 18px; flex: 0 0 18px; border-radius: 4px; object-fit: contain; }
:global(.creation-model-select__tooltip) { box-sizing: border-box; display: flex; width: 320px; min-height: 140px; flex-direction: column; gap: 10px; padding: 14px; }
:global(.creation-model-select__tooltip-heading) { display: flex; align-items: center; gap: 7px; }
:global(.creation-model-select__tooltip-heading img) { width: 24px; height: 24px; border-radius: 5px; object-fit: contain; }
:global(.creation-model-select__tooltip strong) { color: #fff; font-size: 13px; font-weight: 700; }
:global(.creation-model-select__tooltip p) { flex: 1; margin: 0; color: #c8c8c8; font-size: 12px; line-height: 1.65; }
:global(.creation-model-select__tooltip-provider) { color: #858585; font-size: 10px; }
:global(.creation-model-select__tooltip-pricing) { display: flex; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
:global(.creation-model-select__tooltip-pricing a) { color: #edcf83; font-size: 12px; font-weight: 650; line-height: 18px; text-decoration: none; }
:global(.creation-model-select__tooltip-pricing a:hover) { text-decoration: underline; text-underline-offset: 3px; }
</style>
