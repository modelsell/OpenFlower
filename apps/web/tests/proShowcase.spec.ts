import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountHome, renderHome } from '@openflower/ui/home'

function openPro(language = 'zh-CN') {
  const root = document.createElement('div')
  root.innerHTML = renderHome({ page: 'pro', language })
  document.body.append(root)
  const cleanup = mountHome(root)
  const directory = root.querySelector<HTMLElement>('#om-directory')!
  const showcase = root.querySelector<HTMLElement>('#om-showcase')!
  const field = directory.querySelector<HTMLInputElement>('input[type="search"]')!
  const categories = () => directory.querySelectorAll('.om-category:not([hidden])')
  const count = () => directory.querySelector('output span')?.textContent
  function paths() {
    const links = directory.querySelectorAll<HTMLAnchorElement>('.om-category:not([hidden]) li:not([hidden]) .om-tool-link')
    return Array.from(links, a => a.pathname)
  }
  function search(value: string) {
    field.value = value
    field.dispatchEvent(new Event('input', { bubbles: true }))
    return paths()
  }
  return { root, cleanup, directory, showcase, categories, paths, count, search }
}

afterEach(() => document.body.replaceChildren())

describe('OpenFlower Pro introduction', () => {
  it.each(['zh-CN', 'en-US'])('links every listed tool to Pro and supports bilingual search in %s', (language) => {
    const { directory, cleanup, search, categories, count } = openPro(language)
    const tools = Array.from(directory.querySelectorAll<HTMLAnchorElement>('.om-tool-link'))
    expect(directory.querySelectorAll('.om-category')).toHaveLength(8)
    expect(tools).toHaveLength(94)
    expect(new Set(tools.map(link => link.pathname)).size).toBe(tools.length)
    expect(tools.every(link => link.origin === 'https://app.openflower.cc' && link.textContent?.trim())).toBe(true)
    expect(search('配音')).toEqual(['/audio/speech', '/audio/dubbing'])
    expect(search(' MiDi ')).toEqual(['/music-studio'])
    expect(search('3D 导演台')).toEqual(['/board'])
    expect(search('voice cloning')).toEqual(['/audio/voice_clone'])
    expect(search('视频与特效')).toHaveLength(19)
    expect(search('图生视频')).toEqual(['/video'])
    expect(search('字幕')).toEqual(['/sequence', '/listen'])
    expect(categories()).toHaveLength(2)
    expect(count()).toBe('2')
    expect(search('<unknown>')).toEqual([])
    expect(categories()).toHaveLength(0)
    expect(directory.querySelector<HTMLElement>('.om-empty')!.hidden).toBe(false)
    expect(count()).toBe('0')
    expect(search('')).toHaveLength(6)
    expect(directory.querySelector<HTMLElement>('.om-empty')!.hidden).toBe(true)
    cleanup()
  })

  it('switches tool categories and restores the chosen category or all tools after search', () => {
    const { directory, categories, paths, count, cleanup, search } = openPro()
    const select = (id: string) => directory.querySelector<HTMLButtonElement>(`button[data-filter="${id}"]`)!.click()
    expect(directory.querySelectorAll('button[data-filter]')).toHaveLength(9)
    expect(categories()).toHaveLength(1)
    expect(paths()).toHaveLength(6)
    expect(paths()).toContain('/board')
    const samples = {
      image: '/image', video: '/video', audio: '/audio/speech', agent: '/agent',
      studio: '/comic', personal: '/projects', explore: '/explore', board: '/board',
    }
    for (const [id, path] of Object.entries(samples)) {
      select(id)
      expect(categories()).toHaveLength(1)
      expect(paths()).toContain(path)
      expect(count()).toBe(String(paths().length))
    }
    select('video')
    const selected = paths()
    expect(selected).toHaveLength(19)
    expect(search('调色')).toEqual(['/color-lab'])
    expect(search('')).toEqual(selected)
    expect(count()).toBe('19')
    select('all')
    expect(categories()).toHaveLength(8)
    expect(paths()).toHaveLength(94)
    expect(search('调色')).toEqual(['/color-lab'])
    expect(search('')).toHaveLength(94)
    expect(count()).toBe('94')
    cleanup()
    select('board')
    expect(search('调色')).toHaveLength(94)
  })

  it('shows one gallery at a time and lets each gallery select one of three screenshots', () => {
    const { showcase, cleanup } = openPro()
    const active = () => showcase.querySelectorAll('.om-captures:not([hidden])')
    const select = (id: string) => showcase.querySelector<HTMLButtonElement>(`button[data-filter="${id}"]`)!.click()
    expect(showcase.querySelectorAll('button[data-filter]')).toHaveLength(4)
    expect(showcase.querySelectorAll('.om-captures')).toHaveLength(4)
    expect(active()).toHaveLength(1)
    expect(active()[0].querySelector('img')?.src).toContain('pro-director.webp')
    const samples = { stage: 'stage', design: 'lighting', post: 'music', film: 'director' }
    for (const [id, image] of Object.entries(samples)) {
      select(id)
      expect(active()).toHaveLength(1)
      const gallery = active()[0]
      expect(gallery.querySelector('img')?.src).toContain(`pro-${image}.webp`)
      expect(gallery.querySelectorAll('figure button.om-capture')).toHaveLength(3)
      const radios = gallery.querySelectorAll<HTMLInputElement>('input[type="radio"]')
      const labels = gallery.querySelectorAll('label')
      expect(radios).toHaveLength(3)
      expect(labels).toHaveLength(3)
      expect(radios[0].checked).toBe(true)
      labels[2].click()
      expect(radios[2].checked).toBe(true)
      expect(radios[0].checked).toBe(false)
    }
    cleanup()
    select('post')
    expect(active()[0].querySelector('img')?.src).toContain('pro-director.webp')
  })

  it('opens the chosen screenshot and navigates across the ends of the gallery', () => {
    const { root, cleanup } = openPro()
    const dialog = root.querySelector('dialog')!
    dialog.showModal = vi.fn(() => { dialog.open = true })
    const cards = root.querySelectorAll<HTMLButtonElement>('.om-capture')
    expect(cards).toHaveLength(12)
    cards[0].click()
    expect(dialog.open).toBe(true)
    expect(dialog.querySelector('img')?.src).toContain('pro-director.webp')
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    expect(dialog.querySelector('img')?.src).toContain('pro-review.webp')
    dialog.querySelector<HTMLButtonElement>('[data-next]')!.click()
    expect(dialog.querySelector('#om-viewer-name')?.textContent).toBe('短片导演')
    cleanup()
  })
})
