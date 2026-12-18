<script setup lang="ts">
import { inject } from 'vue'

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
</script>

<template>
  <div class="music-mode-form">
    <continueClipInfo :list="list" />

    <section class="form-section">
      <div class="section-heading">
        <label>创意描述</label>
        <button type="button" @click="musicState.prompt = ''">清空</button>
      </div>
      <n-input
        v-model:value="musicState.prompt"
        type="textarea"
        :autosize="{ minRows: 6, maxRows: 12 }"
        maxlength="2000"
        show-count
        placeholder="描述音乐的主题、情绪、节奏、乐器和使用场景..."
      />
    </section>

    <section class="form-section">
      <div class="switch-row">
        <span>
          <b>纯音乐</b>
          <small>开启后不生成人声和歌词</small>
        </span>
        <n-switch v-model:value="musicState.instrumental" size="small" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.music-mode-form { display: flex; flex-direction: column; color: #f5f5f5; }
.form-section { padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
.section-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.section-heading label { color: #f5f5f5; font-size: 12px; font-weight: 650; letter-spacing: .04em; }
.section-heading button { padding: 4px 0; border: 0; color: #777; background: none; font-size: 11px; cursor: pointer; }
.section-heading button:hover { color: #edcf83; }
.switch-row { display: flex; min-height: 50px; align-items: center; justify-content: space-between; padding: 0 11px; border: 1px solid rgba(255,255,255,.08); border-radius: 6px; background: #181818; }
.switch-row span { display: flex; flex-direction: column; gap: 2px; }
.switch-row b { color: #ddd; font-size: 11px; font-weight: 600; }
.switch-row small { color: #686868; font-size: 9px; }
:deep(.n-input) { background: #141414 !important; border-radius: 6px !important; }
</style>
