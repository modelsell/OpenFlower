import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import { addAsset } from '@/api/assets'
import { useAssetStore } from '@/store/modules/assets'

vi.mock('@/api/assets', () => ({ addAsset: vi.fn() }))
vi.mock('@/store', () => ({ useAuthStore: () => ({ userInfo: { id: 3 } }) }))

describe('asset store ownership', () => {
  const asset = { id: '1', type: 'text' as const, url: 'Example preset' }

  it('keeps a preset associated with a canvas in My Assets when the server assigns no team', async () => {
    vi.mocked(addAsset).mockResolvedValueOnce({ data: { ...asset, teamId: null } } as Awaited<ReturnType<typeof addAsset>>)
    const store = useAssetStore(createPinia())
    await store.addAsset({ ...asset, canvasId: 'canvas-fixture' })
    expect(store.myAssets).toHaveLength(1)
    expect(store.teamAssets).toHaveLength(0)
  })

  it('places a saved team item in Team Assets', async () => {
    vi.mocked(addAsset).mockResolvedValueOnce({ data: { ...asset, teamId: 7 } } as Awaited<ReturnType<typeof addAsset>>)
    const store = useAssetStore(createPinia())
    await store.addAsset({ ...asset, teamId: 7 })
    expect(store.teamAssets).toHaveLength(1)
    expect(store.myAssets).toHaveLength(0)
  })
})
