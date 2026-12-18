import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import MusicForm from '../src/views/music/song/components/major.vue'

vi.mock('../src/api/aiMusic', () => ({ default: { getClassifysList: vi.fn().mockResolvedValue({ data: { moods: [], styles: [] } }) } }))

describe('music reference availability', () => {
  it('shows the unavailable reference upload without accepting a file that cannot affect generation', async () => {
    const wrapper = mount(MusicForm, {
      global: { stubs: { continueClipInfo: true, NInput: true, NSelect: true, NPopover: true, SvgIcon: true } },
    })
    try {
      await flushPromises()
      expect(wrapper.text()).toContain('当前默认音乐网关尚未开放参考音频上传接口。')
      expect(wrapper.find('.reference-upload__button').attributes('disabled')).toBeDefined()
      expect(wrapper.find('input[type="file"]').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'NUpload' }).exists()).toBe(false)
    } finally { wrapper.unmount() }
  })
})
