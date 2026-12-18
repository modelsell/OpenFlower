import { defineComponent, onMounted, onUnmounted, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import MusicWorkspace from '../src/views/music/index.vue'

const lifecycle = vi.hoisted(() => ({ songMount: vi.fn(), songUnmount: vi.fn(), toolsMount: vi.fn() }))
vi.mock('../src/views/music/song/index.vue', () => ({
  default: defineComponent({
    setup() {
      const prompt = ref('')
      onMounted(lifecycle.songMount)
      onUnmounted(lifecycle.songUnmount)
      return { prompt }
    },
    template: '<section class="song-creation"><input v-model="prompt" aria-label="歌词"/><audio src="https://example.com/saved-song.mp3" controls/></section>',
  }),
}))
vi.mock('../src/views/music/MusicTools.vue', () => ({
  default: defineComponent({
    emits: ['openCreation'],
    setup() { onMounted(lifecycle.toolsMount) },
    template: '<section class="music-tools"><button @click="$emit(\'openCreation\')">返回歌曲创作</button></section>',
  }),
}))
const Shell = defineComponent({ template: '<section class="tools-shell"><slot name="content"/></section>' })

describe('music workspace integration', () => {
  it('keeps song creation and its player mounted while opening tools and returning to creation', async () => {
    vi.clearAllMocks()
    const wrapper = mount(MusicWorkspace, { global: { stubs: { CreationStudioShell: Shell, SvgIcon: true } } })
    try {
      await flushPromises()
      const song = wrapper.find('.song-creation')
      const player = song.find('audio').element
      await song.find('input').setValue('Keep these lyrics')
      expect(lifecycle.songMount).toHaveBeenCalledTimes(1)
      expect(lifecycle.toolsMount).not.toHaveBeenCalled()
      expect(wrapper.find('.music-workspace__creation').attributes('style') || '').not.toContain('display: none')

      await wrapper.findAll('.music-workspace__tabs button')[1].trigger('click'); await flushPromises()
      expect(wrapper.find('.music-workspace__creation').attributes('style')).toContain('display: none')
      expect(wrapper.find('.music-tools').isVisible()).toBe(true)
      expect(lifecycle.toolsMount).toHaveBeenCalledTimes(1)
      expect(lifecycle.songUnmount).not.toHaveBeenCalled()
      expect(wrapper.findAll('.music-workspace__tabs button')[1].attributes('aria-pressed')).toBe('true')

      await wrapper.find('.music-tools button').trigger('click'); await flushPromises()
      expect(wrapper.find('.music-workspace__creation').attributes('style') || '').not.toContain('display: none')
      expect(wrapper.find('.tools-shell').attributes('style')).toContain('display: none')
      expect(song.find('input').element.value).toBe('Keep these lyrics')
      expect(song.find('audio').element).toBe(player)

      await wrapper.findAll('.music-workspace__tabs button')[1].trigger('click'); await flushPromises()
      expect(lifecycle.songMount).toHaveBeenCalledTimes(1)
      expect(lifecycle.toolsMount).toHaveBeenCalledTimes(1)
    } finally { wrapper.unmount() }
  })
})
