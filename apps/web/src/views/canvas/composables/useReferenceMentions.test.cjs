require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const {
  buildAudioMentionOptions,
  parseReferenceTokens,
  compileReferencePrompt,
  rewriteReferenceTokensAfterReorder,
  rewriteReferenceTokensForQueueChange,
} = require('./useReferenceMentions.ts')

// buildAudioMentionOptions：去重并生成 @音频N
assert.deepEqual(
  buildAudioMentionOptions(['https://cdn.example.com/a.mp3', 'https://cdn.example.com/a.mp3', 'https://cdn.example.com/b.wav']).map((o) => ({ token: o.token, mediaType: o.mediaType, index: o.index })),
  [
    { token: '音频1', mediaType: 'audio', index: 1 },
    { token: '音频2', mediaType: 'audio', index: 2 },
  ],
)

// parseReferenceTokens：音频与图/视频分离
const parsed = parseReferenceTokens('看 @图1 配 @视频2 加 @音频1 和 @音频3')
assert.deepEqual(parsed.imageIndices, [1])
assert.deepEqual(parsed.videoIndices, [2])
assert.deepEqual(parsed.audioIndices, [1, 3])

// compileReferencePrompt：@音频N 编译为 @AudioN
const compiled = compileReferencePrompt({
  prompt: '配 @音频1 与 @音频2',
  imageUrls: [],
  videoUrls: [],
  audioUrls: ['https://cdn.example.com/a.mp3', 'https://cdn.example.com/b.wav'],
})
assert.equal(compiled.prompt, '配 @Audio1 与 @Audio2')
assert.equal(compiled.hasMediaRefs, true)
assert.deepEqual(compiled.invalidTokens, [])
assert.deepEqual(compiled.audioUrls, ['https://cdn.example.com/a.mp3', 'https://cdn.example.com/b.wav'])
assert.equal(compiled.referenceMentions.filter((m) => m.mediaType === 'audio').length, 2)

// compileReferencePrompt：音频缺 URL 时标记为非法 token
const missing = compileReferencePrompt({ prompt: '配 @音频2', audioUrls: ['https://cdn.example.com/a.mp3'] })
assert.deepEqual(missing.invalidTokens, ['@音频2'])

// rewrite：重排音频不影响图/视频
assert.equal(
  rewriteReferenceTokensAfterReorder({
    prompt: '@音频1 @音频2',
    kind: '音频',
    beforeUrls: ['https://cdn.example.com/a.mp3', 'https://cdn.example.com/b.wav'],
    afterUrls: ['https://cdn.example.com/b.wav', 'https://cdn.example.com/a.mp3'],
  }),
  '@音频2 @音频1',
)

// rewrite：队列变化（删除第一个音频）
assert.equal(
  rewriteReferenceTokensForQueueChange({
    prompt: '@音频1 @音频2',
    kind: '音频',
    beforeUrls: ['https://cdn.example.com/a.mp3', 'https://cdn.example.com/b.wav'],
    afterUrls: ['https://cdn.example.com/b.wav'],
  }).trim(),
  '@音频1',
)

console.log('reference mentions audio tests passed')
