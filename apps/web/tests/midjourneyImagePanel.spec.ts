import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8')

describe('Midjourney image operation panel', () => {
  it('switches Midjourney and Niji to their dedicated controls and request path', () => {
    const form = source('src/views/image/aiDrawInputItem.vue')
    const draw = source('src/views/image/draw.vue')

    expect(form).toContain("form.modelId === 'midjourney' || form.modelId === 'niji'")
    expect(form).toContain('buildMidjourneyPrompt')
    expect(form).toContain("t('creation.form.mjSettings')")
    expect(source('src/locales/creation.ts')).toContain("mjSettings: 'Midjourney 设置'")
    expect(form).toContain('catalogModel: form.modelId')
    expect(form).toContain("mode: form.modelId === 'niji' ? 'niji' : 'v'")
    expect(draw).toContain('v-if="isMidjourney"')
    expect(draw).toContain("t('creation.image.standardGeneration')")
    expect(source('src/locales/creation.ts')).toContain("standardGeneration: '常规生成'")
    expect(draw).toContain("t('creation.image.fastGeneration')")
    expect(source('src/locales/creation.ts')).toContain("fastGeneration: '快速生成'")
  })
})
