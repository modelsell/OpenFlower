import { arrow, icon, proLink } from './elements.mjs';
import { proTools } from './pro-tools.mjs';

const tools = proTools.flatMap(group => group.sections.flatMap(section => section.tools));
const names = new Map(tools.map(([path, ...labels]) => [path, labels]));
export const toolCount = tools.length;

// Each image is a capture from the local Pro demo project. Some studios live inside the canvas.
const captures = {
  director: {
    path: '/film',
    caption: [
      '把红衣旅人和暮色海岸分别设为人物、场景参考。导入参考片，先分析切镜节奏，再审阅剧本。',
      'Set separate references for the traveler and the coast. Analyze the cut points in a reference video before reviewing the script.',
    ],
  },
  storyboard: {
    path: '/storyboard',
    caption: [
      '每张分镜都有独立的画面、时长、运镜和台词。只想改掌心那一镜，可以单独重画或配音。',
      'Give each shot its own frame, duration, camera move and line of dialogue. Redraw or revoice just the close-up of the petal.',
    ],
  },
  canvas: {
    path: '/board',
    caption: [
      '把分镜送入画布，沿着连线查看关键帧、视频和配音怎样汇成短片。常用的节点组合可以存为模板。',
      'Send shots to the canvas and trace how keyframes, clips and voice tracks come together. Save a set of nodes as a template.',
    ],
  },
  stage: {
    path: '/board', title: ['角色走位', 'Character blocking'],
    caption: [
      '在画布的 3D 导演台摆放三位角色，选好行走或对话姿势，再微调头部朝向和手臂角度。',
      'Block three characters on the canvas in 3D. Choose a walking or speaking pose, then fine-tune the head and arms.',
    ],
  },
  camera: {
    path: '/board', title: ['机位预演', 'Camera moves'],
    caption: [
      '用全景交代三人的位置，切到近景看表情。调整焦距和画幅，录下两个机位之间的运镜轨迹。',
      'Check the group in a wide shot, then cut to a close-up. Adjust the focal length and aspect ratio and record a move between cameras.',
    ],
  },
  blocking: {
    path: '/white-presets',
    caption: [
      '从人物走动、车辆跟拍到穿越建筑，先看白模里的动作和镜头路径，再用它们指导视频生成。',
      'Preview a walk, car chase or architectural fly-through in a simple 3D scene. Use the motion as a reference for a new video.',
    ],
  },
  lighting: {
    path: '/photography',
    caption: [
      '给同一瓶香水试几种布光。拖动光源确定方向和高度，调整色温与亮度，再选择需要的商品图角度。',
      'Test lighting setups for the same perfume bottle. Position a light, adjust its color and intensity, then choose the camera angles.',
    ],
  },
  model: {
    path: '/spatial',
    caption: [
      '设置瓶身的直径、高度和材质色，旋转检查轮廓。下载 GLB 模型，或导出环绕展示的转台视频。',
      'Set the vase diameter, height and material color. Inspect the silhouette from all sides and export a GLB model or a turntable video.',
    ],
  },
  color: {
    path: '/color-lab',
    caption: [
      '拖动分界线，对照原片与调色结果。结合 RGB 直方图调整冷暖和明暗，导出 .cube 文件复用这套色调。',
      'Drag the divider across the shot to compare grades. Check the RGB histogram, fine-tune the look and save it as a .cube LUT.',
    ],
  },
  music: {
    path: '/music-studio',
    caption: [
      '把主题曲拆成前奏、主歌、副歌和尾奏。拖动乐段，改写旋律，试听不同版本后导出音频或 MIDI。',
      'Arrange an intro, verse, chorus and outro. Reorder sections, edit the melody and compare takes before exporting audio or MIDI.',
    ],
  },
  sequence: {
    path: '/sequence',
    caption: [
      '让花瓣落下时恰好响起下一句旁白。在独立轨道上移动画面、声音和字幕，预览后导出 MP4。',
      'Time a line of narration to the falling petal. Move images, sound and subtitles on separate tracks, then preview and export an MP4.',
    ],
  },
  review: {
    path: '/rooms', title: ['协作审片', 'Team review'],
    caption: [
      '在第七秒标出花蕊，写下“音乐提前半拍进入”。伙伴可以直接定位到这一帧，对照不同版本确认修改。',
      'Pin a note to the flower at seven seconds asking for the music to start half a beat earlier. Teammates can jump to that frame and compare cuts.',
    ],
  },
};

const tours = [
  { id: 'film', symbol: 'film', label: ['短片创作', 'Filmmaking'], shots: ['director', 'storyboard', 'canvas'] },
  { id: 'stage', symbol: 'modeling', label: ['3D 预演', '3D staging'], shots: ['stage', 'camera', 'blocking'] },
  { id: 'design', symbol: 'image', label: ['视觉设计', 'Visual design'], shots: ['lighting', 'model', 'color'] },
  { id: 'post', symbol: 'music', label: ['后期与审片', 'Post & review'], shots: ['music', 'sequence', 'review'] },
];

function switcher(items, title, locale) {
  return `<div class="om-switcher" role="group" aria-label="${title}" hidden>
    ${items.map(({ id, symbol, label, size }, i) =>
      `<button type="button" data-filter="${id}" aria-pressed="${i === 0}">
        ${icon(symbol)}<span>${label[locale]}</span>${size ? `<small>${size}</small>` : ''}
      </button>`).join('')}
  </div>`;
}

function tourPanel({ id, shots, label }, c, images, locale) {
  return `<fieldset class="om-captures" data-panel="${id}" aria-label="${label[locale]}">
    ${shots.map((image, i) => {
      const { path, title, caption } = captures[image];
      const name = (title ?? names.get(path))[locale];
      return `<input type="radio" class="om-tour-radio" name="om-scene-${id}" id="om-scene-${image}" ${i === 0 ? 'checked' : ''}>
        <label for="om-scene-${image}">
          <strong><small>0${i+1}</small>${name}</strong>
          <span>${caption[locale]}</span>
        </label>
        <figure>
          <button type="button" class="om-capture" aria-haspopup="dialog" aria-label="${c.enlarge} · ${name}">
            <img loading="lazy" decoding="async" src="${images[image]}" alt="${name}" width="1800" height="${image === 'lighting' ? 1000 : 1055}">
            ${icon('expand')}
          </button>
          <figcaption>
            <p>${caption[locale]}</p>
            <div>
              <button type="button" aria-haspopup="dialog">${icon('expand')}${c.enlarge}</button>
              ${proLink(c.launch + names.get(path)[locale], 'om-studio-link', path)}
            </div>
          </figcaption>
        </figure>`;
    }).join('')}
  </fieldset>`;
}

export function showcase(c, images, locale) {
  return `<section class="om-pro-section om-container" id="om-showcase" tabindex="-1" aria-labelledby="om-showcase-title">
    <div class="om-section-heading om-tour-heading">
      <div><p class="om-eyebrow">01 / ${c.gallery}</p><h2 id="om-showcase-title">${c.galleryTitle}</h2></div>
      ${switcher(tours, c.gallery, locale)}
    </div>
    ${tours.map(tour => tourPanel(tour, c, images, locale)).join('')}
    <dialog class="om-viewer" aria-labelledby="om-viewer-name" aria-describedby="om-viewer-caption">
      <div class="om-viewer-bar">
        <strong id="om-viewer-name" aria-live="polite"></strong>
        <span></span>
        <button type="button" data-prev aria-label="${c.previous}">${arrow}</button>
        <button type="button" data-next aria-label="${c.next}">${arrow}</button>
        <button type="button" data-close aria-label="${c.close}" autofocus>${icon('close')}</button>
      </div>
      <div class="om-viewer-scroll" tabindex="0"><img src="${images.director}" loading="lazy" alt="" width="1800" height="1055"></div>
      <small>↔ &nbsp;${c.pan}</small>
      <p id="om-viewer-caption"></p>
    </dialog>
  </section>`;
}

export function directory(c, locale) {
  const symbols = { board: 'film', image: 'image', video: 'video', audio: 'music', agent: 'nodes', studio: 'modeling', personal: 'projects', explore: 'explore' };
  const categories = proTools.map(({ id, label, sections }) => ({
    id, label, symbol: symbols[id], size: sections.reduce((n, section) => n + section.tools.length, 0),
  }));
  categories.push({ id: 'all', symbol: 'layers', label: ['全部功能', 'All tools'], size: toolCount });
  const groups = proTools.map(({ id, label, intro, sections }) =>
    `<div class="om-category" data-panel="${id}">
      <h3>${label[locale]}</h3>
      <p>${intro[locale]}</p>
      <div class="om-groups">${sections.map(section => `<div>
        <h4>${section.label[locale]}</h4>
        <ul>${section.tools.map(([path, ...labels]) =>
          `<li>${proLink(labels[locale], 'om-tool-link', path)}</li>`).join('')}</ul>
      </div>`).join('')}</div>
    </div>`);
  return `<section class="om-pro-section om-container" id="om-directory" tabindex="-1" aria-labelledby="om-directory-title">
    <div class="om-section-heading om-tour-heading">
      <div><p class="om-eyebrow">04 / ${c.directory}</p><h2 id="om-directory-title">${c.directoryTitle}</h2></div>
      <div class="om-filter" hidden>
        <label>${icon('search')}<input type="search" aria-label="${c.search}" placeholder="${c.search}" autocomplete="off"></label>
        <output aria-live="polite"><span></span> / ${toolCount}</output>
      </div>
    </div>
    <div class="om-library">
      ${switcher(categories, c.directory, locale)}
      <div class="om-results">
        <p class="om-empty" hidden>${c.noResults}</p>
        ${groups.join('')}
      </div>
    </div>
    <p class="om-directory-note">${c.note}</p>
  </section>`;
}

// Without JavaScript the categories remain stacked and their links and radio controls still work.
function mountSwitcher(section, signal, onSelect) {
  const bar = section.querySelector('.om-switcher');
  const options = [...bar.querySelectorAll('button')];
  function select(button) {
    for (const option of options) option.setAttribute('aria-pressed', String(button === option));
    onSelect(button.dataset.filter);
  }
  options.forEach((button, i) => {
    button.addEventListener('click', () => select(button), { signal });
    button.addEventListener('keydown', event => {
      const n = options.length;
      const next = { ArrowRight: i+1, ArrowDown: i+1, ArrowLeft: i-1, ArrowUp: i-1, Home: 0, End: n-1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = options[(next + n) % n];
      select(target);
      target.focus();
    }, { signal });
  });
  bar.hidden = false;
  select(options[0]);
}

function mountViewer(root, signal) {
  const dialog = root.querySelector('.om-viewer');
  const cards = [...root.querySelectorAll('.om-captures figure')];
  const image = dialog.querySelector('img');
  const viewport = dialog.querySelector('.om-viewer-scroll');
  let index = 0;
  function show(next) {
    index = (next + cards.length) % cards.length;
    const card = cards[index];
    const source = card.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    image.height = Number(source.getAttribute('height'));
    dialog.querySelector('#om-viewer-name').textContent = source.alt;
    dialog.querySelector('.om-viewer-bar span').textContent = `${index + 1} / ${cards.length}`;
    dialog.querySelector('#om-viewer-caption').textContent = card.querySelector('p').textContent;
    if (!dialog.open) dialog.showModal();
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = 0;
  }
  cards.forEach((card, i) => {
    for (const button of card.querySelectorAll('button')) {
      button.addEventListener('click', () => show(i), { signal });
    }
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close(), { signal });
  dialog.querySelector('[data-next]').addEventListener('click', () => show(index + 1), { signal });
  dialog.querySelector('[data-prev]').addEventListener('click', () => show(index - 1), { signal });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  }, { signal });
  dialog.addEventListener('keydown', event => {
    if (event.target.matches('.om-viewer-scroll')) return;
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  }, { signal });
}

const aliases = {
  '/board': '3D 导演台 运镜 节点 分镜画布 3D stage camera',
  '/image': '文生图 图生图 AI 绘画 text to image',
  '/video': '图生视频 文生视频 image to video text to video',
  '/timeline': '视频剪辑',
  '/white-presets': '运镜 走位 camera motion',
  '/sequence': '字幕 时间线 MP4 视频剪辑 captions timeline',
  '/audio/speech': 'AI 配音 文字转语音 语音合成 TTS',
  '/photography': '布光 打光 lighting',
  '/color-lab': 'LUT .cube',
  '/spatial': 'GLB 建模 modeling',
  '/music-studio': 'MIDI 乐谱',
  '/rooms': '协作审片 review',
};

const simplify = text => text.toLowerCase().replace(/[\s·-]/g, '');

function mountDirectory(root, signal) {
  const bar = root.querySelector('.om-filter');
  const search = bar.querySelector('input');
  const groups = [...root.querySelectorAll('.om-category')];
  const filters = [...root.querySelectorAll('[data-filter]')];
  let active;
  // Index both languages and the names shown in the gallery, once per mount.
  const terms = new Map();
  for (const group of proTools) {
    for (const section of group.sections) {
      for (const [path, ...labels] of section.tools) {
        const titles = Object.values(captures).filter(shot => shot.path === path).flatMap(shot => shot.title ?? []);
        const words = [...group.label, ...section.label, ...labels, ...titles, aliases[path] ?? ''];
        terms.set(path, words.map(simplify).join('|'));
      }
    }
  }
  const index = groups.map(group => [...group.querySelectorAll('.om-groups > div')].map(section => ({
    section,
    items: [...section.querySelectorAll('li')].map(item => ({
      item, text: terms.get(item.querySelector('a').pathname),
    })),
  })));

  function update() {
    const query = simplify(search.value);
    const selected = query ? 'all' : active;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === selected)));
    let count = 0;
    groups.forEach((group, i) => {
      let hits = 0;
      for (const { section, items } of index[i]) {
        const before = hits;
        for (const { item, text } of items) {
          item.hidden = !text.includes(query);
          if (!item.hidden) hits++;
        }
        section.hidden = before === hits;
      }
      group.hidden = hits === 0 || (selected !== 'all' && selected !== group.dataset.panel);
      if (!group.hidden) count += hits;
    });
    bar.querySelector('output span').textContent = count;
    root.querySelector('.om-empty').hidden = count > 0;
  }
  mountSwitcher(root, signal, id => {
    active = id;
    search.value = '';
    update();
  });
  bar.hidden = false;
  search.addEventListener('input', update, { signal });
}

export function mountPro(root, signal) {
  const gallery = root.querySelector('#om-showcase');
  mountSwitcher(gallery, signal, id => {
    for (const panel of gallery.querySelectorAll('.om-captures')) panel.hidden = panel.dataset.panel !== id;
  });
  mountViewer(gallery, signal);
  mountDirectory(root.querySelector('#om-directory'), signal);
}
