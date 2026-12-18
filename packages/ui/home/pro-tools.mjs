// Paths and Chinese names follow OpenFlower Pro's navigation (toolPath and actionTitle).
// Each tool is [path, Chinese name, English name].
export const proTools = [
  {
    id: 'board',
    label: ['画布与短片', 'Canvas & film'],
    intro: [
      '把剧本拆成分镜，在导演画布上安排机位，再用多轨剪辑调整画面、旁白与配乐。',
      'Break a script into shots, frame each one on the canvas and edit the footage, narration and score on separate tracks.',
    ],
    sections: [
      {
        label: ['画布与项目', 'Canvas projects'],
        tools: [
          ['/board', '导演画布', 'Director’s Canvas'],
          ['/board/blank', '新建空白画布', 'New Blank Canvas'],
          ['/projects/board', '我的画布', 'My Canvases'],
        ],
      },
      {
        label: ['短片制作', 'Short films'],
        tools: [
          ['/film', '短片导演', 'Film Director'],
          ['/storyboard', '分镜工作台', 'Storyboard Studio'],
          ['/sequence', '多轨剪辑', 'Multitrack Editor'],
        ],
      },
    ],
  },
  {
    id: 'image',
    label: ['图像与设计', 'Image & design'],
    intro: [
      '从文字或参考图生成画面，调整光线、重绘选区，再把图片和文字分层排版。',
      'Start with a prompt or reference image, adjust the lighting, repaint selected areas and arrange text and images in layers.',
    ],
    sections: [
      {
        label: ['生成与设计', 'Create and design'],
        tools: [
          ['/image', '生成图像', 'Image Generator'],
          ['/photography', '多角度摄影棚', 'Multi-Angle Photo Studio'],
          ['/influencer', 'AI 人物写真', 'AI Portraits'],
          ['/image/character', '角色设计', 'Character Design'],
          ['/image/moodboard', '情绪板', 'Moodboard'],
        ],
      },
      {
        label: ['修改画面', 'Image editing'],
        tools: [
          ['/image/edit', '编辑图像', 'Image Editor'],
          ['/retouch', '局部修图', 'Retouching'],
          ['/image/inpaint', '局部重绘', 'Inpainting'],
          ['/image/outpaint', '智能扩图', 'Outpainting'],
          ['/image/relight', '重新打光', 'Relighting'],
        ],
      },
      {
        label: ['合成与精修', 'Compositing and finishing'],
        tools: [
          ['/cutout', '图片抠图', 'Background Removal'],
          ['/image/layers', '图片拆层', 'Layer Extraction'],
          ['/composition', '图层工作台', 'Layer Editor'],
          ['/image/upscale', '智能放大', 'Image Upscaling'],
          ['/image/face_swap', '图像换脸', 'Photo Face Swap'],
          ['/image/character_swap', '角色替换', 'Character Replacement'],
        ],
      },
    ],
  },
  {
    id: 'video',
    label: ['视频与特效', 'Video & effects'],
    intro: [
      '用首尾帧或白模设计镜头，选中一段画面单独修改，对照多个版本后导出。',
      'Plan a shot with start and end frames or a 3D blocking reference, edit a selected section and compare versions before export.',
    ],
    sections: [
      {
        label: ['拍摄与生成', 'Shooting and generation'],
        tools: [
          ['/video', '生成视频', 'Video Generator'],
          ['/video/frames', '首尾帧', 'Start and End Frames'],
          ['/video/extend', '延长视频', 'Video Extension'],
          ['/white_model', '视频转白模', 'Video to 3D Blocking'],
          ['/white-presets', '预置白模库', '3D Blocking Presets'],
          ['/cinema', '电影工作室', 'Cinema Studio'],
          ['/shorts-studio', '单条短视频', 'Short Video Studio'],
          ['/recast', '选角改片', 'Recasting'],
        ],
      },
      {
        label: ['编辑与交付', 'Editing and delivery'],
        tools: [
          ['/timeline', '快速剪辑', 'Quick Edit'],
          ['/editing-room', '局部改片', 'Selective Video Editing'],
          ['/video/video_edit', '文字改片', 'Edit Video by Prompt'],
          ['/variations', '多版改片', 'Compare Edits'],
          ['/gpu', '转码与导出', 'Transcoding and Export'],
        ],
      },
      {
        label: ['人物与特效', 'Characters and effects'],
        tools: [
          ['/effects', '视频特效', 'Video Effects'],
          ['/video/restyle', '风格迁移', 'Style Transfer'],
          ['/video/motion', '动作迁移', 'Motion Transfer'],
          ['/lipsync-studio', '口型同步', 'Lip Sync'],
          ['/video/video_face_swap', '视频换脸', 'Video Face Swap'],
          ['/video_cutout', '视频抠像', 'Video Keying'],
        ],
      },
    ],
  },
  {
    id: 'audio',
    label: ['音频与音乐', 'Audio & music'],
    intro: [
      '给不同角色分配声音，按画面添加拟音与配乐，再分轨调整音量和节奏。',
      'Cast voices for each character, add sound effects and music to picture, then adjust levels and timing track by track.',
    ],
    sections: [
      {
        label: ['语音与对白', 'Voice and dialogue'],
        tools: [
          ['/audio/speech', '文本配音', 'Text to Speech'],
          ['/audio/dialogue', '多人对白', 'Multi-Speaker Dialogue'],
          ['/audio/voice_design', '音色设计', 'Voice Design'],
          ['/audio/voice_clone', '音色克隆', 'Voice Cloning'],
          ['/audio/voice', '变声器', 'Voice Changer'],
          ['/audio/translate', '语音翻译', 'Speech Translation'],
        ],
      },
      {
        label: ['音乐与声音', 'Music and sound'],
        tools: [
          ['/audio/music', '生成音乐', 'Music Generator'],
          ['/music-studio', '编曲工作室', 'Music Arranger'],
          ['/audio/lyrics', '歌词创作', 'Lyric Writing'],
          ['/audio/sfx', '音效', 'Sound Effects'],
          ['/audio/stems', '音轨分离', 'Stem Separation'],
          ['/audio/score', '视频配乐', 'Video Scoring'],
        ],
      },
      {
        label: ['录音与后期', 'Recording and post-production'],
        tools: [
          ['/audio/transcribe', '语音转写', 'Transcription'],
          ['/listen', '实时字幕', 'Live Captions'],
          ['/audio/dubbing', '视频配音', 'Video Dubbing'],
          ['/soundstage', '视频声音设计', 'Sound Design for Video'],
          ['/mixer', '多轨混音', 'Multitrack Mixer'],
          ['/audio_master', '音频精修', 'Audio Mastering'],
        ],
      },
    ],
  },
  {
    id: 'agent',
    label: ['智能体与工作流', 'Agent & workflows'],
    intro: [
      '让智能体拟定创作计划，逐步调整后送入画布，或把常用流程存成可复用的应用。',
      'Review the agent’s plan, refine each step and send it to the canvas or save a workflow as a reusable app.',
    ],
    sections: [
      {
        label: ['智能创作', 'Creative agent'],
        tools: [
          ['/agent', '新对话', 'New Chat'],
          ['/agent/temporary', '临时对话', 'Temporary Chat'],
          ['/skills', '技能库', 'Skill Library'],
        ],
      },
      {
        label: ['模板与应用', 'Templates and apps'],
        tools: [
          ['/studio/templates', '创意模板', 'Creative Templates'],
          ['/studio/apps', '工作流应用', 'Workflow Apps'],
        ],
      },
      {
        label: ['MCP 与扩展', 'MCP and integrations'],
        tools: [
          ['/connect', 'MCP 与密钥', 'MCP and Keys'],
          ['/connect/tools', '外部工具', 'External Tools'],
          ['/plugins', '创作软件插件', 'Creative Software Plugins'],
        ],
      },
    ],
  },
  {
    id: 'studio',
    label: ['特色工具', 'Specialty tools'],
    intro: [
      '把剧本排成漫画，从商品资料制作海报，或用户型图和实景照片编排房屋漫游。',
      'Lay out a comic from a script, design a poster from product details or build a property tour from floor plans and photos.',
    ],
    sections: [
      {
        label: ['故事与设计', 'Story and design'],
        tools: [
          ['/comic', '漫画工作台', 'Comic Studio'],
          ['/animation', '动画故事', 'Animated Stories'],
          ['/motion-studio', '动态设计', 'Motion Design'],
        ],
      },
      {
        label: ['营销与短片', 'Marketing and shorts'],
        tools: [
          ['/marketing', '营销工作台', 'Marketing Studio'],
          ['/faceless-studio', '不露脸频道', 'Faceless Channel'],
          ['/content-factory', '系列短片', 'Short Video Series'],
          ['/insights', '开场分析', 'Opening Scene Analysis'],
        ],
      },
      {
        label: ['声音与画面', 'Sound and visuals'],
        tools: [
          ['/music-cards', '音乐贺卡', 'Musical Greeting Cards'],
          ['/lyric_video', '歌词视频', 'Lyric Video'],
          ['/mixed_media', '混合媒介', 'Mixed Media'],
          ['/color-lab', '调色工作台', 'Color Grading'],
        ],
      },
      {
        label: ['空间与互动', '3D and interactive media'],
        tools: [
          ['/spatial', '三维工作台', '3D Studio'],
          ['/property-studio', '房产工作室', 'Property Studio'],
          ['/games', '游戏工作室', 'Game Studio'],
          ['/stories', '互动故事', 'Interactive Stories'],
        ],
      },
    ],
  },
  {
    id: 'personal',
    label: ['项目与协作', 'Projects & teams'],
    intro: [
      '按项目整理素材、角色和任务，邀请伙伴在具体时间点标注画面，留下审片意见。',
      'Organize assets, characters and tasks by project, then invite teammates to annotate specific frames and review the cut.',
    ],
    sections: [
      {
        label: ['项目管理', 'Project management'],
        tools: [
          ['/projects', '项目空间', 'Project Workspace'],
          ['/library', '我的素材', 'My Assets'],
          ['/identities', '角色库', 'Character Library'],
        ],
      },
      {
        label: ['协作与记录', 'Teamwork and history'],
        tools: [
          ['/rooms', '团队空间', 'Team Workspace'],
          ['/history', '任务记录', 'Task History'],
          ['/series', '系列记录', 'Series History'],
        ],
      },
    ],
  },
  {
    id: 'explore',
    label: ['发现与学习', 'Explore & learn'],
    intro: [
      '浏览作品和提示词，匿名对比两个模型的结果，或跟着短片课程完成练习。',
      'Browse work and prompts, compare two model outputs in a blind test or follow a short filmmaking course.',
    ],
    sections: [
      {
        label: ['看作品', 'Browse work'],
        tools: [
          ['/explore', '灵感库', 'Inspiration Library'],
          ['/feed', '作品放映', 'Showcase'],
          ['/community', '创作社区', 'Creator Community'],
        ],
      },
      {
        label: ['交流与学习', 'Participate and learn'],
        tools: [
          ['/contests', '创作比赛', 'Creative Contests'],
          ['/arena', '对比台', 'Model Comparisons'],
          ['/learn', '创作学院', 'Creator Academy'],
        ],
      },
    ],
  },
];
