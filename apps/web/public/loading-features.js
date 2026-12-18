(() => {
  const features = [
    'AI 对话：从一个问题出发，整理思路、撰写内容，让灵感继续生长。',
    'AI 图像：用文字描述想象中的画面，把创意变成看得见的作品。',
    'AI 视频：将文字或图像转化为动态影像，让故事动起来。',
    'AI 音乐：描述风格与灵感，创作属于你的旋律和歌曲。',
    'AI 音频：让文字变成语音，也能将录音转写为文字。',
    '3D 建模：从文字或图像出发，探索立体创作的更多可能。',
    '无限画布：把对话、图像和视频放在同一张画布上，自由连接灵感。',
    '项目协作：将作品与素材归入项目，和团队一起推进创作。',
  ]

  // Shared by the startup screen and Vue overlays, without waiting for the app bundle.
  window.startOpenFlowerLoading = (element) => {
    let index = Math.floor(Math.random() * features.length)
    element.textContent = features[index]

    const timer = window.setInterval(() => {
      if (!element.isConnected) {
        window.clearInterval(timer)
        return
      }

      index = (index + 1 + Math.floor(Math.random() * (features.length - 1))) % features.length
      element.textContent = features[index]
    }, 5000)

    return () => window.clearInterval(timer)
  }

  const feature = document.querySelector('.openflower-loading-feature')
  if (feature) window.startOpenFlowerLoading(feature)
})()
