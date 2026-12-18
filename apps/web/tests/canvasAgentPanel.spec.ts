import { afterEach, describe, expect, it } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import CanvasAgentPanel from '../src/views/canvas/components/panels/CanvasAgentPanel.vue'

const wrappers: ReturnType<typeof shallowMount>[] = []
afterEach(() => wrappers.splice(0).forEach(wrapper => wrapper.unmount()))

function panel(props: Record<string, unknown> = {}) {
  const wrapper = shallowMount(CanvasAgentPanel, {
    props: {
      open: true,
      busy: false,
      phase: '',
      messages: [],
      model: 'model-a',
      models: [{ label: '模型 A', value: 'model-a' }, { label: '模型 B', value: 'model-b' }],
      selectedCount: 2,
      ...props,
    },
    global: {
      stubs: {
        Button: { props: ['disabled', 'attrType'], template: '<button :disabled="disabled" :type="attrType || \'button\'"><slot /></button>' },
        Select: { props: ['value', 'options', 'disabled'], emits: ['update:value'], template: '<select :value="value" :disabled="disabled" @change="$emit(\'update:value\', $event.target.value)"><option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option></select>' },
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

describe('canvas agent panel', () => {
  it('sends trimmed text once and clears only the submitted draft', async () => {
    const wrapper = panel()
    const input = wrapper.get('textarea')
    await input.setValue('  帮我整理选中的素材  ')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('send')).toEqual([['帮我整理选中的素材']])
    expect((input.element as HTMLTextAreaElement).value).toBe('')
    expect(wrapper.text()).toContain('已选中 2 个节点')
  })

  it('keeps a new draft across busy and phase changes, and blocks duplicate sends', async () => {
    const wrapper = panel()
    const input = wrapper.get('textarea')
    await input.setValue('第一条请求')
    await wrapper.get('form').trigger('submit')
    await wrapper.setProps({ busy: true, phase: '正在生成' })
    await input.setValue('下一条请求')
    await wrapper.setProps({ phase: '正在整理画布' })
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('send')).toEqual([['第一条请求']])
    expect((input.element as HTMLTextAreaElement).value).toBe('下一条请求')
    expect((input.element as HTMLTextAreaElement).disabled).toBe(false)
    await wrapper.get('[aria-label="停止助手"]').trigger('click')
    expect(wrapper.emitted('stop')).toHaveLength(1)
    expect(wrapper.text()).toContain('停止助手不会撤销已提交的生成任务。')
    await wrapper.setProps({ busy: false })
    expect((input.element as HTMLTextAreaElement).value).toBe('下一条请求')
  })

  it.each([
    { readonly: true },
    { models: [] },
    { model: '' },
    { model: 'removed-model' },
  ])('does not send without edit access and a currently available model: %j', async overrides => {
    const wrapper = panel(overrides)
    await wrapper.get('textarea').setValue('创建一个节点')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('send')).toBeUndefined()
    expect((wrapper.get('[aria-label="发送消息"]').element as HTMLButtonElement).disabled).toBe(true)
  })

  it('does not send during Chinese composition or when inserting a line break', async () => {
    const wrapper = panel()
    const input = wrapper.get('textarea')
    await input.setValue('中文输入')
    await input.trigger('keydown', { key: 'Enter', isComposing: true })
    await input.trigger('keydown', { key: 'Enter', keyCode: 229 })
    await input.trigger('keydown', { key: 'Enter', shiftKey: true })
    expect(wrapper.emitted('send')).toBeUndefined()
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('send')).toEqual([['中文输入']])
  })

  it('renders model and tool content as plain text with collapsed tool status', () => {
    const content = '<img src=x onerror="alert(1)"><script>alert(2)</script>'
    const wrapper = panel({ messages: [
      { id: 'reply', role: 'assistant', content },
      { id: 'tool', role: 'tool', content, title: '创建文本节点', status: 'success' },
      { id: 'failure', role: 'error', content },
    ] })

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.get('.canvas-agent-message-content').text()).toBe(content)
    expect(wrapper.get('details').attributes('open')).toBeUndefined()
    expect(wrapper.get('summary').text()).toContain('创建文本节点')
    expect(wrapper.get('summary').text()).toContain('已完成')
  })

  it('lets an example prepare a draft without immediately sending or losing it on close', async () => {
    const wrapper = panel()
    await wrapper.get('.canvas-agent-example').trigger('click')
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toContain('选中的素材')
    expect(wrapper.emitted('send')).toBeUndefined()
    await wrapper.setProps({ open: false })
    expect(wrapper.find('aside').exists()).toBe(false)
    await wrapper.setProps({ open: true })
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toContain('选中的素材')
  })

  it('emits model, clear and close actions without touching the parent-owned messages', async () => {
    const messages = [{ id: 'reply', role: 'assistant', content: '已完成' }]
    const wrapper = panel({ messages })
    await wrapper.get('select').setValue('model-b')
    await wrapper.get('[aria-label="清空会话"]').trigger('click')
    await wrapper.get('[aria-label="关闭画布助手"]').trigger('click')
    expect(wrapper.emitted('update:model')).toEqual([['model-b']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(messages).toEqual([{ id: 'reply', role: 'assistant', content: '已完成' }])
  })
})
