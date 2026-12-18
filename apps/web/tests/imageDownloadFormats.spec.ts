import { shallowMount } from '@vue/test-utils'
import WishGridCard from '../src/components/common/WishGridCard.vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadCanvasImage, alignImageFilenameWithBlob } from '../src/views/canvas/utils/downloadMedia'

vi.mock('@/hooks/useBasicLayout', () => ({ useBasicLayout: () => ({ isMobile: false }) }))
vi.mock('@/hooks/useIsDark', () => ({ useIsDark: () => false }))
vi.mock('@/utils/wishCommon', () => ({ downloadFileSimple: vi.fn() }))

const createObjectURL = vi.fn(() => 'blob:download')
const revokeObjectURL = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = createObjectURL
    static revokeObjectURL = revokeObjectURL
  })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks(); vi.clearAllTimers(); vi.useRealTimers() })

describe('original image downloads', () => {
  it('keeps GIF and SVG originals in result card previews', () => {
    const urls = ['https://img.aiggc.com/animation.gif?token=1', 'https://img.aiggc.com/icon.svg#view', 'https://img.aiggc.com/photo.png']
    const wrapper = shallowMount(WishGridCard, { props: { imageUrls: urls }, global: { stubs: { SvgIcon: true } } })
    const images = wrapper.findAll('img')
    expect(images[0].attributes('src')).toBe(urls[0])
    expect(images[1].attributes('src')).toBe(urls[1])
    expect(images[2].attributes('src')).toContain('x-oss-process=image/resize')
    wrapper.unmount()
  })
  it.each([
    ['image/webp', 'webp'], ['image/gif', 'gif'], ['image/svg+xml; charset=utf-8', 'svg'], ['image/png', 'png'], ['image/jpeg', 'jpg'],
  ])('preserves %s bytes and extension', async (type, extension) => {
    const blob = new Blob(['original image bytes'], { type })
    vi.mocked(fetch).mockResolvedValue({ ok: true, blob: async () => blob } as Response)
    const downloads: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { downloads.push(this.download) })
    await downloadCanvasImage('https://cdn.example.com/output.png', { prompt: '生成素材' })
    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(downloads).toEqual([`生成素材.${extension}`])
    expect(await alignImageFilenameWithBlob('original.png', blob)).toBe(`original.${extension}`)
  })
})
