import { ref, watch, type Ref } from 'vue'
import { listMyAssets, listTeamAssets } from '@/api/assets'
import { cleanUrl } from './utils/cleanUrl'

export type SubjectOption = {
  id: string
  name: string
  desc?: string
  voice_id?: string
  images: string[]
  scope: 'mine' | 'team'
  assetId: string
}

function normalizeSubjectFromAsset(it: any, scope: 'mine' | 'team'): SubjectOption | null {
  if (!it) return null
  const source = (it as any)?.source || {}
  const imagesRaw = Array.isArray(source?.images) ? source.images : []
  const baseImage = String(it.url || '').trim()
  const images = [baseImage, ...imagesRaw]
    .map((u) => String(u || '').trim())
    .filter((u) => !!u)
    .filter((u, i, arr) => arr.indexOf(u) === i)
    .slice(0, 3)
  if (!images.length) return null
  const id = String(source?.subjectId || `subject_${it.id}` || '').trim()
  if (!id) return null
  const name = String(source?.subjectName || it.title || id).trim()
  const desc = String(source?.subjectDesc || '').trim()
  const voiceId = String(source?.voiceId || source?.voice_id || '').trim()
  return {
    id,
    name,
    desc: desc || undefined,
    voice_id: voiceId || undefined,
    images,
    scope,
    assetId: String(it.id || '')
  }
}

export function useSubjectLibrary(currentTeamId: Ref<number | null>) {
  const subjectLibrary = ref<SubjectOption[]>([])
  const subjectLibraryLoading = ref(false)
  const subjectLibraryLoadedAt = ref(0)

  async function loadSubjectLibrary(force = false) {
    if (subjectLibraryLoading.value) return
    const now = Date.now()
    if (!force && subjectLibraryLoadedAt.value && now - subjectLibraryLoadedAt.value < 30_000) return
    subjectLibraryLoading.value = true
    try {
      const myRes: any = await listMyAssets({ category: 'role' })
      const teamId = Number(currentTeamId.value || 0)
      const teamRes: any = teamId ? await listTeamAssets({ teamId, category: 'role' }) : null
      const myRows = (myRes?.data || myRes?.rows || []) as any[]
      const teamRows = (teamRes?.data || teamRes?.rows || []) as any[]
      const next: SubjectOption[] = []
      for (const row of myRows) {
        const item = normalizeSubjectFromAsset(row, 'mine')
        if (item) next.push(item)
      }
      for (const row of teamRows) {
        const item = normalizeSubjectFromAsset(row, 'team')
        if (item) next.push(item)
      }
      subjectLibrary.value = next
      subjectLibraryLoadedAt.value = now
    } catch {
      // ignore
    } finally {
      subjectLibraryLoading.value = false
    }
  }

  watch(() => currentTeamId.value, () => { loadSubjectLibrary(true) })

  function extractSubjectsFromPrompt(prompt: string, options: SubjectOption[]) {
    const text = String(prompt || '')
    const re = /@([A-Za-z0-9_\-]+)/g
    const map = new Map(options.map((s) => [String(s.id), s]))
    const seen = new Set<string>()
    const list: SubjectOption[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      const id = String(m[1] || '').trim()
      if (!id || seen.has(id)) continue
      const hit = map.get(id)
      if (hit) {
        list.push(hit)
        seen.add(id)
      }
    }
    return list
  }

  function buildViduSubjectsList(subjects: SubjectOption[]) {
    return subjects
      .map((s) => {
        const id = String(s.id || '').trim()
        const images = Array.isArray(s.images) ? s.images.map((u) => String(u || '').trim()).filter(Boolean).slice(0, 3) : []
        if (!id || !images.length) return null
        const voiceId = String(s.voice_id || '').trim()
        return { id, images, ...(voiceId ? { voice_id: voiceId } : {}) }
      })
      .filter(Boolean)
      .slice(0, 7) as Array<{ id: string; images: string[]; voice_id?: string }>
  }

  function mergeViduSubjectsWithRefs(subjectsList: Array<{ id: string; images: string[]; voice_id?: string }>, refs: any[]) {
    const normalized = (subjectsList || [])
      .map((s) => {
        const id = String(s?.id || '').trim()
        const images = Array.isArray(s?.images) ? s.images.map((u) => cleanUrl(u)).filter(Boolean).slice(0, 3) : []
        if (!id || !images.length) return null
        const voiceId = String((s as any)?.voice_id || '').trim()
        return { id, images, ...(voiceId ? { voice_id: voiceId } : {}) }
      })
      .filter(Boolean) as Array<{ id: string; images: string[]; voice_id?: string }>
    const seen = new Set<string>()
    for (const s of normalized) {
      for (const img of s.images || []) seen.add(String(img || ''))
    }
    const refSubjects: Array<{ id: string; images: string[] }> = []
    const refList = Array.isArray(refs) ? refs : []
    for (const u of refList) {
      const url = cleanUrl(u)
      if (!url || seen.has(url)) continue
      seen.add(url)
      refSubjects.push({ id: `ref_${refSubjects.length + 1}`, images: [url] })
    }
    return [...normalized, ...refSubjects].slice(0, 7)
  }

  function applySubjectRefToBody(body: any, subjectRef: string) {
    if (!body || !subjectRef) return
    if (Array.isArray(body.images)) {
      const merged = [subjectRef, ...body.images]
        .map((u: any) => String(u || '').trim())
        .filter(Boolean)
        .filter((u: string, i: number, arr: string[]) => arr.indexOf(u) === i)
        .slice(0, 7)
      body.images = merged
      return
    }
    if (typeof body.image_url === 'string' || typeof body.image_url === 'undefined') {
      body.image_url = subjectRef
    }
  }

  return {
    subjectLibrary,
    loadSubjectLibrary,
    extractSubjectsFromPrompt,
    buildViduSubjectsList,
    mergeViduSubjectsWithRefs,
    applySubjectRefToBody
  }
}
