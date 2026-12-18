<script setup lang="ts">
import { computed } from 'vue'
import { SvgIcon } from '@/components/common'

interface LyricSection {
  title: string
  lines: string[]
}

const props = defineProps<{
  currentMusic: Tp.MusicInfo | null
}>()

const emit = defineEmits<{
  (event: 'close'): void
}>()

const rawLyrics = computed(() => {
  if (!props.currentMusic || props.currentMusic.instrumental) return ''
  return (props.currentMusic.lyrics || '').trim()
})

const parsedLyrics = computed<LyricSection[]>(() => {
  const sections: LyricSection[] = []
  let current: LyricSection = { title: '', lines: [] }

  rawLyrics.value.split('\n').forEach(sourceLine => {
    const line = sourceLine.trim()
    if (!line) return
    if (/^\[.+\]$/.test(line)) {
      if (current.lines.length) sections.push(current)
      current = { title: line, lines: [] }
      return
    }
    current.lines.push(line)
  })

  if (current.lines.length) sections.push(current)
  return sections
})

const genre = computed(() => [
  props.currentMusic?.songMood,
  props.currentMusic?.categoryName || props.currentMusic?.chnCatName,
].filter(Boolean).join(' · '))
</script>

<template>
  <aside class="lyrics-panel" aria-label="歌曲歌词">
    <header class="lyrics-panel__header">
      <div>
        <span>LYRICS</span>
        <h2>歌词</h2>
      </div>
      <button type="button" aria-label="关闭歌词" @click="emit('close')">
        <SvgIcon icon="tabler:x" />
      </button>
    </header>

    <div class="lyrics-panel__song">
      <img v-if="currentMusic?.imageUrl" :src="currentMusic.imageUrl" alt="" />
      <div v-else class="lyrics-panel__cover-placeholder">
        <SvgIcon icon="mingcute:music-line" />
      </div>
      <div>
        <strong>{{ currentMusic?.title || '无标题' }}</strong>
        <span>{{ genre || '音乐作品' }}</span>
      </div>
    </div>

    <div class="lyrics-panel__content">
      <div v-if="parsedLyrics.length" class="lyrics-sections">
        <section v-for="(section, index) in parsedLyrics" :key="`${section.title}-${index}`">
          <h3 v-if="section.title">{{ section.title }}</h3>
          <p v-for="(line, lineIndex) in section.lines" :key="lineIndex">{{ line }}</p>
        </section>
      </div>
      <div v-else class="lyrics-panel__empty">
        <SvgIcon icon="tabler:notes-off" />
        <p>这首音乐暂无歌词</p>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.lyrics-panel { display: flex; width: 100%; height: 100%; min-height: 0; flex-direction: column; color: #f5f5f5; background: #181818; border-left: 1px solid rgba(255,255,255,.09); box-shadow: -18px 0 50px rgba(0,0,0,.32); }
.lyrics-panel__header { display: flex; min-height: 72px; align-items: center; justify-content: space-between; padding: 0 20px; border-bottom: 1px solid rgba(255,255,255,.08); }
.lyrics-panel__header div { display: flex; flex-direction: column; gap: 2px; }
.lyrics-panel__header span { color: #edcf83; font-size: 8px; font-weight: 800; letter-spacing: .18em; }
.lyrics-panel__header h2 { margin: 0; color: #f5f5f5; font-size: 17px; font-weight: 650; }
.lyrics-panel__header button { display: grid; width: 34px; height: 34px; place-items: center; border: 1px solid rgba(255,255,255,.08); border-radius: 7px; color: #999; background: #222; cursor: pointer; }
.lyrics-panel__header button:hover { color: #fff; border-color: rgba(255,255,255,.2); }
.lyrics-panel__song { display: flex; min-width: 0; align-items: center; gap: 12px; padding: 16px 20px; border-bottom: 1px solid rgba(255,255,255,.07); }
.lyrics-panel__song img, .lyrics-panel__cover-placeholder { width: 52px; height: 52px; flex: 0 0 52px; border-radius: 8px; object-fit: cover; }
.lyrics-panel__cover-placeholder { display: grid; place-items: center; color: #777; background: #292929; }
.lyrics-panel__song > div:last-child { display: flex; min-width: 0; flex-direction: column; gap: 5px; }
.lyrics-panel__song strong, .lyrics-panel__song span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lyrics-panel__song strong { color: #eee; font-size: 13px; }
.lyrics-panel__song span { color: #777; font-size: 10px; }
.lyrics-panel__content { min-height: 0; flex: 1; overflow-y: auto; padding: 24px 22px 48px; scrollbar-width: thin; }
.lyrics-sections { display: flex; flex-direction: column; gap: 26px; }
.lyrics-sections section { display: flex; flex-direction: column; gap: 8px; }
.lyrics-sections h3 { margin: 0 0 3px; color: #edcf83; font-size: 10px; font-weight: 700; letter-spacing: .08em; }
.lyrics-sections p { margin: 0; color: #d4d4d4; font-size: 13px; line-height: 1.75; white-space: normal; }
.lyrics-panel__empty { display: flex; height: 100%; min-height: 240px; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #656565; }
.lyrics-panel__empty :deep(svg) { font-size: 28px; }
.lyrics-panel__empty p { margin: 0; font-size: 11px; }
</style>
