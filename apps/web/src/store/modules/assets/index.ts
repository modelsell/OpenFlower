import { defineStore } from 'pinia'
import { store } from '@/store'
import type { AssetItem, AssetState, AssetType, AssetCategory, AssetNodeType } from './helper'
import { getLocalKey } from './helper'
import { listRecentAssets, listMyAssets, listPublicAssets, listTeamAssets, addAsset as addAssetAPI, markAssetUsed as markAssetUsedAPI, deleteAsset as deleteAssetAPI, updateAsset as updateAssetAPI } from '@/api/assets'
import { useAuthStore } from '@/store'

function safeParse<T>(s: string | null): T | null {
  try { return s ? JSON.parse(s) as T : null } catch { return null }
}

export const useAssetStore = defineStore('asset-store', {
  state: (): AssetState => ({
    recentAssets: [],
    myAssets: [],
    teamAssets: [],
    publicAssets: [],
    searchQuery: '',
    typeFilter: null,
    categoryFilter: null,
    loading: false,
  }),
  getters: {
  },
  actions: {
    async fetchRecent(limit: number = 50) {
      this.loading = true
      try {
        const res = await listRecentAssets({ limit })
        if (res?.data) this.recentAssets = res.data
        else this.recentAssets = this.readLocal('recent')
      } finally { this.loading = false }
    },
    async fetchMy(opts?: { type?: AssetType; category?: AssetCategory; q?: string }) {
      this.loading = true
      try {
        const res = await listMyAssets({ type: opts?.type, category: opts?.category, q: opts?.q })
        if (res?.data) this.myAssets = res.data
        else this.myAssets = this.readLocal('my')
      } finally { this.loading = false }
    },
    async fetchPublic(opts?: { type?: AssetType; category?: AssetCategory; q?: string }) {
      this.loading = true
      try {
        const res = await listPublicAssets({ type: opts?.type, category: opts?.category, q: opts?.q })
        if (res?.data) this.publicAssets = res.data
      } finally { this.loading = false }
    },
    async fetchTeam(opts?: { teamId: number; type?: AssetType; category?: AssetCategory; q?: string }) {
      this.loading = true
      try {
        const res = await listTeamAssets({ teamId: Number(opts!.teamId), type: opts?.type, category: opts?.category, q: opts?.q })
        if (res?.data) this.teamAssets = res.data
      } finally { this.loading = false }
    },
    async addAsset(data: { type: AssetType; category?: AssetCategory; url: string; title?: string; coverUrl?: string; tags?: string[]; nodeType?: AssetNodeType | null; source?: { nodeId?: string; projectId?: string; nodeType?: AssetNodeType | null }; teamId?: number; canvasId?: string }) {
      const sourceWithNodeType = { ...(data.source || {}), nodeType: data.nodeType }
      const res = await addAssetAPI({ ...data, source: sourceWithNodeType, isPublic: 0 })
      const saved = res?.data ? { ...res.data, nodeType: (res.data as any).nodeType ?? data.nodeType, source: (res.data as any).source ?? sourceWithNodeType } : null
      const item: AssetItem = saved || { id: String(Date.now()), type: data.type, category: data.category, url: data.url, title: data.title, coverUrl: data.coverUrl, teamId: data.teamId, isPublic: 0, tags: data.tags, createdAt: new Date().toISOString(), usageCount: 0, nodeType: data.nodeType, source: sourceWithNodeType }
      if (Number(item.teamId) > 0) {
        this.teamAssets = [item, ...this.teamAssets]
      } else {
        this.myAssets = [item, ...this.myAssets]
        this.writeLocal('my', this.myAssets)
      }
      try { (window as any).$message?.success('已添加到资产') } catch {}
      return item
    },
    async addFromNode(payload: { nodeId: string; type: AssetType; category?: AssetCategory; url: string; title?: string; nodeType?: AssetNodeType | null; canvasId?: string; teamId?: number }) {
      const auth = useAuthStore()
      const projectId = ''
      return await this.addAsset({ type: payload.type, category: payload.category, url: payload.url, title: payload.title, nodeType: payload.nodeType, source: { nodeId: payload.nodeId, projectId, nodeType: payload.nodeType }, canvasId: payload.canvasId, teamId: payload.teamId })
    },
    async markUsed(assetId: string) {
      try { await markAssetUsedAPI(assetId) } catch {}
      const arrs: AssetItem[][] = [this.recentAssets, this.myAssets, this.teamAssets, this.publicAssets]
      const now = new Date().toISOString()
      for (const arr of arrs) {
        const idx = arr.findIndex(x => String(x.id) === String(assetId))
        if (idx >= 0) { const item = { ...arr[idx] }; item.lastUsedAt = now; item.usageCount = (item.usageCount || 0) + 1; arr.splice(idx, 1, item) }
      }
      const recent = this.recentAssets.filter(Boolean).sort((a,b)=>String(b.lastUsedAt||'').localeCompare(String(a.lastUsedAt||'')))
      this.recentAssets = recent
      this.writeLocal('recent', recent)
    },
    async remove(assetId: string) {
      let ok = false
      try {
        const rsp: any = await deleteAssetAPI(String(assetId))
        ok = !!(rsp?.ok || rsp?.data?.ok)
      } catch {}
      if (!ok) { try { (window as any).$message?.error('删除失败') } catch {}; return }
      this.myAssets = (this.myAssets || []).filter(x => String(x.id) !== String(assetId))
      this.teamAssets = (this.teamAssets || []).filter(x => String(x.id) !== String(assetId))
      this.recentAssets = (this.recentAssets || []).filter(x => String(x.id) !== String(assetId))
      this.writeLocal('my', this.myAssets)
      this.writeLocal('recent', this.recentAssets)
      try { (window as any).$message?.success('已移除资产') } catch {}
    },
    async update(assetId: string, data: Partial<AssetItem>) {
      let saved: AssetItem | null = null
      try {
        const rsp = await updateAssetAPI(String(assetId), data)
        saved = (rsp as any)?.data || null
      } catch {}
      const next = (saved || { id: assetId, ...(data as any) }) as AssetItem
      this.myAssets = (this.myAssets || []).filter(x => String(x.id) !== String(assetId))
      this.teamAssets = (this.teamAssets || []).filter(x => String(x.id) !== String(assetId))
      const isTeam = Number((next as any).teamId || 0) > 0
      if (isTeam) {
        this.teamAssets = [{ ...next }, ...this.teamAssets]
      } else {
        this.myAssets = [{ ...next }, ...this.myAssets]
      }
      this.writeLocal('my', this.myAssets)
      try { (window as any).$message?.success('已更新资产') } catch {}
      return next
    },
    readLocal(name: 'recent'|'my') {
      const auth = useAuthStore()
      const key = getLocalKey((auth.userInfo||{}).id, name)
      return safeParse<AssetItem[]>(localStorage.getItem(key)) || []
    },
    writeLocal(name: 'recent'|'my', list: AssetItem[]) {
      const auth = useAuthStore()
      const key = getLocalKey((auth.userInfo||{}).id, name)
      const origin = Array.isArray(list) ? list : []
      const sanitized = origin.map((it) => {
        if (it?.type === 'text') {
          const u = String(it.url || '')
          const max = 2000
          return { ...it, url: u.length > max ? u.slice(0, max) : u }
        }
        return it
      })
      const limit = name === 'recent' ? 50 : 200
      const base = sanitized.slice(0, limit)
      try { localStorage.setItem(key, JSON.stringify(base)) } catch {}
    },
  }
})

export function useAssetStoreWithOut() { return useAssetStore(store) }
