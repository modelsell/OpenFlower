require('esbuild-register/dist/node').register({ target: 'es2020' })

const assert = require('node:assert/strict')
const { isUndoProtectedNode } = require('./useCanvasUndoCommands.ts')

{
  const completedVideo = {
    id: 'video-done',
    type: 'video',
    data: {
      content: 'https://cdn.example.com/video.mp4',
      isLoading: false,
      progress: 100,
      videoGenRunId: '123',
    },
  }

  assert.equal(isUndoProtectedNode(completedVideo), false)
}

{
  const runningVideo = {
    id: 'video-running',
    type: 'video',
    data: {
      isLoading: true,
      videoGenRunId: '123',
    },
  }

  assert.equal(isUndoProtectedNode(runningVideo), true)
}

{
  const completedHdVideo = {
    id: 'video-hd-done',
    type: 'video',
    data: {
      isLoading: false,
      progress: 100,
      videoHdInfo: { jobId: 'job-1', status: 'done', progress: 100 },
    },
  }

  assert.equal(isUndoProtectedNode(completedHdVideo), false)
}

{
  const processingHdVideo = {
    id: 'video-hd-processing',
    type: 'video',
    data: {
      isLoading: false,
      videoHdInfo: { jobId: 'job-1', status: 'processing' },
    },
  }

  assert.equal(isUndoProtectedNode(processingHdVideo), true)
}
