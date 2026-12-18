<script setup lang="ts">
import { computed, inject, onMounted, reactive, ref } from 'vue'

import aiMusicApi from '@/api/aiMusic'
import {
  musicStateDefault,
  musicStateProvideKey,
  type musicStateType,
} from '../provideKeys/provideKeys'
import continueClipInfo from './continueClipInfo.vue'

const musicState = inject<musicStateType>(musicStateProvideKey, musicStateDefault)

withDefaults(defineProps<{ list?: Tp.MusicInfo[] }>(), {
  list: () => [],
})

const pageState = reactive<{
  moods: Api.Suno.Classify.info[]
  styles: Api.Suno.Classify.info[]
}>({ moods: [], styles: [] })

const showMetaTags = ref(false)
const singerOptions: Array<{ id: musicStateType['singerGender']; name: string; icon: string }> = [
  { id: 'random', name: '随机', icon: 'tabler:dice-5' },
  { id: 'male', name: '男声', icon: 'tabler:gender-male' },
  { id: 'female', name: '女声', icon: 'tabler:gender-female' },
]
const metaTags = [
  { label: '主歌', value: '[Verse]' },
  { label: '副歌', value: '[Chorus]' },
  { label: '预副歌', value: '[Pre-Chorus]' },
  { label: '桥段', value: '[Bridge]' },
  { label: '前奏', value: '[Intro]' },
  { label: '间奏', value: '[Interlude]' },
  { label: '尾奏', value: '[Outro]' },
]

const styleOptions = computed(() => pageState.styles.map(item => ({ label: item.name, value: item.id })))
const moodOptions = computed(() => pageState.moods.map(item => ({ label: item.name, value: item.id })))

const insertMetaTag = (tag: string) => {
  musicState.prompt = `${musicState.prompt || ''}${musicState.prompt ? '\n' : ''}${tag} `
  showMetaTags.value = false
}

const handleSingerGenderChange = (genderId: musicStateType['singerGender']) => {
  let prompt = (musicState.prompt || '').replace(/\[male vocals\]|\[female vocals\]/g, '').trim()
  if (genderId === 'male') prompt = `[male vocals] ${prompt}`
  if (genderId === 'female') prompt = `[female vocals] ${prompt}`
  musicState.prompt = prompt
  musicState.singerGender = genderId
}

onMounted(async () => {
  const resp = await aiMusicApi.getClassifysList()
  pageState.moods = [...(resp.data.moods || []), { id: 0, name: '自定义' } as Api.Suno.Classify.info]
  pageState.styles = [...(resp.data.styles || []), { id: 0, name: '自定义' } as Api.Suno.Classify.info]
  if (pageState.moods.length && !pageState.moods.some(item => item.id === musicState.moodId))
    musicState.moodId = pageState.moods[0].id
  if (pageState.styles.length && !pageState.styles.some(item => item.id === musicState.styleId))
    musicState.styleId = pageState.styles[0].id
})
</script>

<template>
  <div class="music-mode-form">
    <continueClipInfo :list="list" />

    <section class="form-section">
      <div class="section-heading">
        <label>歌曲名称</label>
        <span>必填</span>
      </div>
      <n-input v-model:value="musicState.title" placeholder="输入歌曲名称" maxlength="80" />
    </section>

    <section class="form-section">
      <div class="section-heading">
        <label>歌词</label>
        <div class="section-heading__actions">
          <n-popover v-model:show="showMetaTags" trigger="click" placement="bottom-start">
            <template #trigger>
              <button type="button">添加段落标签</button>
            </template>
            <div class="meta-tags">
              <button v-for="tag in metaTags" :key="tag.value" type="button" @click="insertMetaTag(tag.value)">
                {{ tag.label }}
              </button>
            </div>
          </n-popover>
          <button type="button" @click="musicState.prompt = ''">清空</button>
        </div>
      </div>
      <n-input
        v-model:value="musicState.prompt"
        type="textarea"
        :autosize="{ minRows: 6, maxRows: 12 }"
        maxlength="2000"
        show-count
        placeholder="输入歌词，可使用主歌、副歌等段落标签..."
      />
    </section>

    <section class="form-section">
      <div class="section-heading"><label>人声</label></div>
      <div class="voice-options">
        <button
          v-for="item in singerOptions"
          :key="item.id"
          type="button"
          :class="{ 'is-active': musicState.singerGender === item.id }"
          @click="handleSingerGenderChange(item.id)"
        >
          <SvgIcon :icon="item.icon" />
          {{ item.name }}
        </button>
      </div>
    </section>

    <section class="form-section settings-grid">
      <div class="section-heading settings-grid__heading"><label>音乐设置</label></div>
      <label class="control">
        <span>风格</span>
        <n-select v-model:value="musicState.styleId" :options="styleOptions" />
      </label>
      <label class="control">
        <span>心情</span>
        <n-select v-model:value="musicState.moodId" :options="moodOptions" />
      </label>
      <label v-if="!musicState.styleId" class="control settings-grid__wide">
        <span>自定义风格</span>
        <n-input v-model:value="musicState.customStyle" placeholder="例如：流行摇滚、轻爵士" />
      </label>
      <label v-if="!musicState.moodId" class="control settings-grid__wide">
        <span>自定义心情</span>
        <n-input v-model:value="musicState.customMood" placeholder="例如：温暖、克制、充满希望" />
      </label>
    </section>

    <section class="form-section">
      <div class="section-heading">
        <label>参考音频</label>
        <span>暂未开放</span>
      </div>
      <p class="section-help">当前默认音乐网关尚未开放参考音频上传接口。</p>
      <div class="reference-upload">
        <button type="button" class="reference-upload__button" disabled aria-describedby="music-reference-unavailable">
          <SvgIcon icon="tabler:upload" />
          <span id="music-reference-unavailable">参考音频上传暂未开放</span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.music-mode-form { display: flex; flex-direction: column; color: #f5f5f5; }
.form-section { padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.section-heading label { color: #f5f5f5; font-size: 12px; font-weight: 650; letter-spacing: .04em; }
.section-heading span, .section-heading button { color: #777; font-size: 11px; }
.section-heading button { padding: 4px 0; border: 0; background: none; cursor: pointer; }
.section-heading button:hover { color: #edcf83; }
.section-heading__actions { display: flex; align-items: center; gap: 10px; }
.section-help { margin: -4px 0 12px; color: #777; font-size: 11px; line-height: 1.55; }
.settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 8px; }
.settings-grid__heading, .settings-grid__wide { grid-column: 1 / -1; }
.settings-grid__heading { margin-bottom: -2px; }
.control { display: flex; min-width: 0; flex-direction: column; gap: 7px; }
.control > span { color: #a7a7a7; font-size: 10px; }
.voice-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.voice-options button { display: flex; min-height: 40px; align-items: center; justify-content: center; gap: 6px; border: 1px solid rgba(255,255,255,.08); border-radius: 6px; color: #999; background: #141414; font-size: 11px; cursor: pointer; }
.voice-options button:hover { color: #fff; border-color: rgba(255,255,255,.2); }
.voice-options button.is-active { color: #0a0a0a; border-color: #edcf83; background: #edcf83; font-weight: 700; }
.voice-options :deep(svg) { font-size: 16px; }
.meta-tags { display: grid; width: 260px; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.meta-tags button { min-height: 32px; border: 1px solid rgba(255,255,255,.08); border-radius: 5px; color: #ccc; background: #2b2b2b; font-size: 11px; cursor: pointer; }
.meta-tags button:hover { color: #111; background: #edcf83; }
.reference-upload { position: relative; display: flex; min-height: 54px; align-items: center; padding: 6px; border: 1px dashed rgba(255,255,255,.14); border-radius: 6px; background: #141414; }
.reference-upload__button { display: flex; width: 100%; min-height: 40px; align-items: center; justify-content: center; gap: 7px; border: 0; color: #aaa; background: transparent; font-size: 11px; cursor: pointer; }
.reference-upload__button span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reference-upload__button:disabled { color: #777; cursor: not-allowed; }
:deep(.n-input), :deep(.n-base-selection) { background: #141414 !important; }
:deep(.n-input), :deep(.n-base-selection-label) { border-radius: 6px !important; }
</style>
