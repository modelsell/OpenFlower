import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

describe('chat visual contract', () => {
  it('uses semantic studio classes across the chat workspace', () => {
    expect(source('src/views/chat/components/sider/index.vue')).toContain('chat-sidebar')
    expect(source('src/views/chat/components/sider/ListItemInfo.vue')).toContain('chat-session')
    expect(source('src/views/chat/components/Header/index.vue')).toContain('chat-header')
    expect(source('src/views/chat/components/Message/index.vue')).toContain('chat-message')
    expect(source('src/views/chat/components/chatInputComp.vue')).toContain('chat-composer')
  })

  it('keeps chat surfaces aligned with the creation studio palette', () => {
    const chatPage = source('src/views/chat/chat.vue')

    expect(chatPage).toContain('--chat-bg: #141414')
    expect(chatPage).toContain('--chat-sidebar: #181818')
    expect(chatPage).toContain('--chat-surface: #242424')
    expect(chatPage).toContain('--chat-accent: #edcf83')
  })

  it('keeps the chat sidebar focused on conversation history', () => {
    const sidebar = source('src/views/chat/components/sider/index.vue')

    expect(sidebar).not.toContain('tab="助手列表"')
    expect(sidebar).not.toContain('清空非置顶记录')
    expect(sidebar).not.toContain('前往工作台')
  })

  it('shows chat model descriptions only when a dropdown item is hovered', () => {
    const composer = source('src/views/chat/components/chatInputComp.vue')

    expect(composer).toContain("h(NTooltip, { placement: 'right', trigger: 'hover'")
    expect(composer).toContain("h('p', model.desc || '暂无模型说明')")
    expect(composer).toContain('https://www.modelsell.com/pricing/')
    expect(composer).toContain('pricingUrl(model.model || option.value)')
    expect(composer).toContain("}, '查看价格')")
    expect(composer).toContain('chat-model-tooltip__pricing')
    expect(composer).not.toContain('chat-model-option__desc')
  })

  it('uses category names as subtle text-only model separators', () => {
    const composer = source('src/views/chat/components/chatInputComp.vue')

    expect(composer).toContain("h('div', { class: 'chat-model-category' }, option?.name || '其他模型')")
    expect(composer).not.toContain('chat-model-category__icon')
  })

  it('shows backend-configured model capabilities on the right of each row', () => {
    const composer = source('src/views/chat/components/chatInputComp.vue')

    expect(composer).toContain('getModelCapabilityLabels(model)')
    expect(composer).toContain("model.isArbitraryMultimodal ? '全模态' : model.isMultimodal ? '多模态'")
    expect(composer).toContain("model.supportsTools ? '工具调用' : ''")
    expect(composer).toContain('chat-model-option__capability')
  })

  it('keeps the selected model visible in the selector without a custom API badge', () => {
    const composer = source('src/views/chat/components/chatInputComp.vue')

    expect(composer).toContain(':value="selectedModelKey"')
    expect(composer).toContain('{{ selectedModelName }}')
    expect(composer).toContain('selectedModelKey.value = val')
    expect(composer).not.toContain('chat-model-option__byok')
    expect(composer).not.toContain("'自定义 API'")
  })

  it('sends with the latest valid dropdown selection while config persistence is pending', () => {
    const chatBase = source('src/views/chat/chatBase.vue')

    expect(chatBase).toContain('options.model = modeActive.value || activeConfig.value.modelInfo.model')
    expect(chatBase).toContain(':modelKey="modeActive"')
    expect(chatBase).toContain('syncActiveModelSelection()')
    expect(chatBase).toContain('configuredOption?.value || firstModel?.value || configuredModel')
  })

  it('opens custom API setup before sending a model without a platform key', () => {
    const chatBase = source('src/views/chat/chatBase.vue')
    const composer = source('src/views/chat/components/chatInputComp.vue')

    expect(chatBase).toContain('selected?.childInfo?.requiresCustomCredential')
    expect(chatBase).toContain('await ensureSelectedModelCredential()')
    expect(chatBase).toContain('fetchModelsellCredential()')
    expect(chatBase).toContain("modelsellStatus.executionMode === 'modelsell_key' && modelsellStatus.hasApiKey")
    expect(chatBase).toContain('showCustomApiSetup.value = true')
    expect(chatBase).toContain('<CustomChatApi @saved="handleCustomChatCredentialSaved" />')
    expect(composer).not.toContain('inputVal.value = ""')
  })
})
