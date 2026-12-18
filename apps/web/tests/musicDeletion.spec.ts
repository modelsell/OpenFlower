import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('music card deletion contract', () => {
  const page = readFileSync(resolve(process.cwd(), 'src/views/music/song/index.vue'), 'utf8')

  it('uses an overlay delete control without reserving card layout space', () => {
    expect(page).toContain('class="music-delete-button"')
    expect(page).toContain('.music-delete-button { position: absolute;')
    expect(page).toContain('.music-track-card:hover .music-delete-button')
    expect(page).toContain('@positive-click="delTask(item)"')
  })

  it('removes the deleted item and closes its active player', () => {
    expect(page).toContain('listArr.value = listArr.value.filter(item => item.id !== data.id)')
    expect(page).toContain('if (currentMusic.value?.id === data.id || lyricsMusic.value?.id === data.id) closeMusicDrawer()')
  })
})
