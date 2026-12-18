import { describe, expect, it } from 'vitest'
import { isLobeIconIdentifier, resolveLobeIconUrl } from '../src/utils/lobeIcon'

describe('LobeHub icon resolver', () => {
  it('maps React component identifiers to static PNG assets', () => {
    expect(resolveLobeIconUrl('ByteDance.Color')).toBe(
      'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/bytedance-color.png',
    )
    expect(resolveLobeIconUrl('OpenAI')).toBe(
      'https://registry.npmmirror.com/@lobehub/icons-static-png/latest/files/dark/openai.png',
    )
    expect(resolveLobeIconUrl('Qwen.Color')).toContain('/dark/qwen-color.png')
    expect(resolveLobeIconUrl('Minimax.Color')).toContain('/dark/minimax-color.png')
  })

  it('keeps legacy URLs readable but rejects arbitrary identifiers', () => {
    expect(resolveLobeIconUrl('https://example.com/icon.png')).toBe('https://example.com/icon.png')
    expect(resolveLobeIconUrl('byte dance')).toBe('')
    expect(isLobeIconIdentifier('ByteDance.Color')).toBe(true)
  })
})
