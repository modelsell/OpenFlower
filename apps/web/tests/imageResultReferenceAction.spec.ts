import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

function source(path: string) {
  return readFileSync(resolve(process.cwd(), path), 'utf8')
}

describe('image result reference action', () => {
  it('shows a per-image hover action and sends the selected URL to the image form', () => {
    const card = source('src/components/common/WishGridCard.vue')
    const result = source('src/views/image/components/drawShowCardNew.vue')
    const form = source('src/views/image/aiDrawInputItem.vue')
    const page = source('src/views/image/draw.vue')
    const upload = source('src/components/common/WishUpload.vue')

    expect(card).toContain('<slot name="imageAction" :url="url" :index="index" />')
    expect(result).toContain('class="image-result-action"')
    expect(result).not.toContain('image-result-action--danger')
    expect(result).toContain('width: 28px')
    expect(result).toContain('height: 28px')
    expect(result).toContain('<template #bottomLeftContent>')
    expect(result).toContain('@click.stop="addReferenceImage(primaryImg)"')
    expect(result).not.toContain('image-result-actions--image')
    expect(result).toContain("$emits('imgUrlOptions', url)")
    expect(result).toContain('return Boolean(primaryImg.value)')
    expect(form).toContain('form.referenceImages.push(url)')
    expect(form).toContain('form.referenceImages.includes(url)')
    expect(form).toContain('return false')
    expect(page).toContain("if (drawComp.value?.imgUrlQuery(input)) isCollapse.value = false")
    expect(upload).toContain('watch(() => [...urlList.value]')
    expect(upload).toContain('normalizedUrls.map(createFinishedFile)')
  })
})
