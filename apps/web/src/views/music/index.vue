<script setup lang="ts">
import { ref } from 'vue'
import SongCreation from './song/index.vue'
import CreationStudioShell from '@/components/creation/CreationStudioShell.vue'
import MusicTools from './MusicTools.vue'

const workspace = ref<'creation' | 'tools'>('creation')
const toolsOpened = ref(false)
function openTools() {
  toolsOpened.value = true
  workspace.value = 'tools'
}
</script>

<template>
  <section class="music-workspace">
    <div v-show="workspace === 'creation'" class="music-workspace__content music-workspace__creation"><SongCreation /></div>
    <CreationStudioShell v-if="toolsOpened" v-show="workspace === 'tools'" class="music-workspace__content" title="音乐工作室" :show-panel="false" :show-toolbar="false">
      <template #content><div class="music-workspace__tools"><MusicTools @open-creation="workspace = 'creation'" /></div></template>
    </CreationStudioShell>
    <nav class="music-workspace__tabs" aria-label="音乐工作室功能">
      <button type="button" :class="{ 'is-active': workspace === 'creation' }" :aria-pressed="workspace === 'creation'" @click="workspace = 'creation'"><SvgIcon icon="tabler:music" /><span>歌曲创作</span></button>
      <button type="button" :class="{ 'is-active': workspace === 'tools' }" :aria-pressed="workspace === 'tools'" @click="openTools"><SvgIcon icon="tabler:adjustments-horizontal" /><span>音乐工具</span></button>
    </nav>
  </section>
</template>

<style scoped>
.music-workspace { display:flex; width:100%; height:100%; min-width:0; min-height:0; flex-direction:row; overflow:hidden; background:#10100f; }
.music-workspace__content { min-width:0; min-height:0; flex:1 1 0; overflow:hidden; }
.music-workspace__tools { height:100%; overflow:auto; }
.music-workspace__tabs { display:flex; width:100px; min-width:100px; flex:0 0 100px; flex-direction:column; align-items:stretch; gap:8px; padding:12px 8px; border-left:1px solid rgba(255,255,255,.08); background:#181818; }
.music-workspace__tabs button { display:flex; min-height:80px; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:10px 4px; border:1px solid transparent; border-radius:7px; color:#888; background:none; font-size:12px; cursor:pointer; }
.music-workspace__tabs button :deep(svg) { font-size:24px; }
.music-workspace__tabs button span { line-height:1.5; white-space:nowrap; }
.music-workspace__tabs button.is-active { border-color:rgba(237,207,131,.25); color:#edcf83; background:rgba(237,207,131,.08); }
.music-workspace__tabs button:focus-visible { outline:2px solid #edcf83; outline-offset:-3px; }
@media(max-width:700px) { .music-workspace__tabs { width:60px; min-width:60px; flex-basis:60px; gap:6px; padding:8px 4px; }.music-workspace__tabs button { min-height:70px; gap:6px; padding:8px 0; font-size:10px; }.music-workspace__tabs button :deep(svg) { font-size:21px; } }
</style>
