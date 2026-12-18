import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('video card model label', () => {
  it('shows the task model instead of a completed status label', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/views/video/components/videoCard.vue'),
      'utf8',
    )

    expect(source).toContain("const modelName = computed(() => props.item.catalogModel || props.item.model || props.item.mode || 'AI Video')")
    expect(source).toContain("props.item.status === 'completed' ? modelName.value")
    expect(source).not.toContain("completed: '已完成'")
    expect(source).not.toContain('<SvgIcon icon="tabler:sparkles" />{{ detail }}')
    expect(source).toContain('preload="auto"')
    expect(source).toContain('@loadeddata="showFirstFrame"')
    expect(source).toContain('video.currentTime = Math.min(0.01, video.duration)')
  })
})
