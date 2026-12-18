import { describe, expect, it } from 'vitest'
import { renderFocusChipContent } from '../src/views/canvas/utils/renderFocusChip'

describe('saved focus chip rendering', () => {
  it('renders injected labels and image attributes as inert data while retaining controls', () => {
    const element = document.createElement('span')
    const label = '<img src=x onerror="alert(1)">'
    renderFocusChipContent(element, { label, sourceUrl: 'x" onerror="alert(1)', alternatives: [1, 2] }, true)
    expect(element.querySelector('.chip-label')?.textContent).toBe(label)
    expect(element.querySelector('[onerror],script')).toBeNull()
    expect(element.querySelectorAll('img')).toHaveLength(1)
    expect(element.querySelector('svg polyline')).not.toBeNull()
    expect(element.querySelector('button')?.dataset.action).toBe('remove')
    renderFocusChipContent(element, { label: 'updated' }, false)
    expect(element.textContent).toBe('updated')
    expect(element.querySelector('button,img,svg')).toBeNull()
  })
})
