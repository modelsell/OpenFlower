import { describe, expect, it, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { NUpload } from 'naive-ui'
import WishUpload from '../src/components/common/WishUpload.vue'

vi.mock('naive-ui', async () => ({ ...(await vi.importActual<any>('naive-ui')), useMessage: () => ({ error: vi.fn(), warning: vi.fn() }) }))
vi.mock('@/api/directUpload', () => ({ uploadFileDirect: vi.fn() }))

describe('reference upload URL lists', () => {
  it('retains existing references on mount and while a new URL is being entered', async () => {
    const wrapper = shallowMount(WishUpload, { props: { max: 10, urlList: ['https://example.com/a.mp4'] } })
    await nextTick()
    expect(wrapper.emitted('update:urlList')).toBeUndefined()
    await wrapper.setProps({ urlList: ['https://example.com/a.mp4', ''] })
    await nextTick()
    expect(wrapper.emitted('update:urlList')).toBeUndefined()
    wrapper.unmount()
  })

  it('applies the size limit after a supported MIME type matches', async () => {
    const wrapper = shallowMount(WishUpload, { props: { max: 10, fileSize: 15, astrictTypes: ['audio/*'] } })
    const beforeUpload = wrapper.findComponent(NUpload).props('onBeforeUpload') as Function
    const oversized = new File(['audio'], 'song.mp3', { type: 'audio/mpeg' })
    Object.defineProperty(oversized, 'size', { value: 16 * 1024 * 1024 })
    expect(await beforeUpload({ file: { file: oversized } })).toBe(false)
    const valid = new File(['audio'], 'song.mp3', { type: 'audio/mpeg' })
    expect(await beforeUpload({ file: { file: valid } })).toBe(true)
    wrapper.unmount()
  })

})
