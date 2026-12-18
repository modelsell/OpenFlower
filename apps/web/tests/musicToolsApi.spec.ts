import { describe, expect, it, vi } from 'vitest'
import { fetchMusicToolHistory } from '../src/api/musicTools'

const request = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('../src/utils/request', () => ({ get: request.get, default: vi.fn() }))

describe('music tools history API', () => {
  it('requests music mode before pagination so speech records cannot crowd out saved music tasks', () => {
    fetchMusicToolHistory({ page: 2, size: 25 })
    expect(request.get).toHaveBeenCalledWith({
      url: '/audio/generations',
      data: { page: 2, size: 25, mode: 'music' },
    })
  })
})
