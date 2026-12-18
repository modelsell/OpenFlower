import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

/* 用内置遍历代替外部 rg，CI runner 上没有 ripgrep */
const listSourceFiles = (dir: string): string[] =>
  readdirSync(resolve(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`
    if (entry.isDirectory())
      return listSourceFiles(path)
    return /\.(vue|ts)$/.test(entry.name) ? [path] : []
  })

const componentFiles = listSourceFiles('src/views/canvas/components')

const workspaceFiles = [
  'src/views/canvas/projects.vue',
  'src/views/canvas/index.vue',
  ...componentFiles,
]

describe('projects and canvas accent color', () => {
  it('uses the homepage champagne gold instead of the legacy cyan palette', () => {
    const source = workspaceFiles.map(file => readFileSync(resolve(process.cwd(), file), 'utf8')).join('\n')

    expect(source).toContain('#edcf83')
    expect(source).not.toMatch(/#00ffc3/i)
    expect(source).not.toMatch(/rgba\(0,\s*255,\s*195/i)
    expect(source).not.toMatch(/#00e0ac|#009975/i)
    expect(source).not.toMatch(/#35ffd0/i)
    expect(source).not.toMatch(/#6fffe5|#8ffff0|#64ffe1/i)
    expect(source).not.toMatch(/(?:text|bg|border|from|to|ring)-teal-\d+/)
    expect(source).not.toMatch(/(?:text|bg|border|from|to|ring)-cyan-\d+/)
    expect(readFileSync(resolve(process.cwd(), 'src/views/canvas/components/modals/CanvasHistory.vue'), 'utf8'))
      .not.toMatch(/(?:text|bg|border)-blue-\d+/)
  })

  it('keeps gold controls readable and removes competing interaction accents', () => {
    const tags = readFileSync(resolve(process.cwd(), 'src/views/canvas/components/TagSelect.vue'), 'utf8')
    const topBar = readFileSync(resolve(process.cwd(), 'src/views/canvas/components/toolbar/CanvasTopBar.vue'), 'utf8')
    const prompt = readFileSync(resolve(process.cwd(), 'src/views/canvas/components/prompt/FocusPromptInput.vue'), 'utf8')

    expect(tags).toContain("bg-[#edcf83] text-black border-[#edcf83]")
    expect(topBar).toContain('!bg-[#edcf83] !border-[#edcf83] !text-black')
    expect(prompt).not.toMatch(/(?:border|bg|hover:bg)-indigo-\d+/)
  })
})
