import { arrow, brandMark, escapeHtml, icon, lines, link, repository, sourceBadge, wave } from './elements.mjs';

function renderToolVisual(tool, c, images) {
  if (tool.id === 'chat') return `<div class="om-chat-art"><div class="om-chat-question">${escapeHtml(tool.prompt)}</div><div class="om-chat-answer">${brandMark}<div><b>OpenFlower</b><p>${escapeHtml(tool.answer)}</p><div class="om-chat-lines" aria-hidden="true"><i></i><i></i><i></i></div></div></div><div class="om-chat-input">${icon('chat')}<span>${escapeHtml(c.connected)}</span>${arrow}</div></div>`;
  if (tool.id === 'music' || tool.id === 'audio') return `<div class="om-sound-art om-sound-art-${tool.id}"><div class="om-record" aria-hidden="true"><div>${brandMark}</div></div><span class="om-art-label">${escapeHtml(tool.label)}</span>${wave()}<p>${escapeHtml(tool.prompt)}</p></div>`;
  if (tool.id === 'modeling') return `<div class="om-model-art"><div class="om-model-grid"></div><div class="om-polyhedron" aria-hidden="true">${Array.from({length: 4}, (_, i) => `<i style="--face:${i}"></i>`).join('')}</div><span class="om-axis" aria-hidden="true">X <i>Y</i> Z</span><span class="om-art-label">3D / PERSPECTIVE</span></div>`;
  const photo = tool.id === 'video' ? images.flight : images.fragrance;
  const image = `<img src="${photo}" alt="${escapeHtml(tool.prompt)}" loading="lazy" width="1152" height="768">`;
  return `<div class="om-image-art ${tool.id === 'video' ? 'om-video-art' : ''}">${image}<span class="om-art-label">${escapeHtml(tool.label)}</span>${tool.id === 'video' ? '<div class="om-film-timeline" aria-hidden="true"><span>00:00</span><i></i><i></i><i></i><i></i><i></i><span>00:05</span></div>' : ''}<div class="om-image-prompt">${icon(tool.id)}<span>${escapeHtml(tool.prompt)}</span></div></div>`;
}

function repositoryLink(label, path = '', classes = 'om-repo-link') {
  return `<a class="${classes}" href="${repository}${path}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}${icon('external')}</a>`;
}

function renderSource(c) {
  const folders = ['apps/web', 'apps/admin', 'apps/api', 'deploy'];
  return `<section class="om-source om-container" id="om-source" tabindex="-1" aria-labelledby="om-source-title">
    <div class="om-source-copy">
      <div class="om-section-heading">
        <p class="om-eyebrow">05 / ${c.sourceBadge}</p>
        <h2 id="om-source-title">${c.sourceTitle}</h2>
        <p>${c.sourceIntro}</p>
      </div>
      <div class="om-source-actions">
        ${repositoryLink(c.sourceLink, '', 'om-button om-button-primary')}
        ${repositoryLink(c.sourceGuide, '/blob/main/docs/deployment/pm2-upload.md')}
        ${repositoryLink(c.sourceContribute, '/blob/main/CONTRIBUTING.md')}
      </div>
      <p class="om-source-cost">${c.sourceCost}</p>
    </div>
    <div class="om-repo">
      <div class="om-repo-title">${icon('code')}<span>modelsell / <strong>OpenFlower</strong></span><small>${icon('branch')}main</small></div>
      <ul>${folders.map((path, i) => `<li>
        <a href="${repository}/tree/main/${path}" target="_blank" rel="noopener noreferrer">
          ${icon('projects')}<code>${path}/</code><span>${c.sourceFolders[i]}</span>${icon('external')}
        </a>
      </li>`).join('')}</ul>
    </div>
    <div class="om-source-license">
      <h3>${icon('license')}OF-NC-SA-1.0</h3>
      <p>${c.sourceTerms}</p>
      ${repositoryLink(c.sourceLicense, '/blob/main/LICENSE')}
    </div>
  </section>`;
}

export function renderStandard(c, images) {
  return `<section class="om-hero om-container" aria-labelledby="om-hero-title">
      <div class="om-hero-copy">
        <div class="om-standard-id">
          <p class="om-edition-name">${icon('layers')}${c.eyebrow}</p>
          <a href="#om-source">${sourceBadge(c.sourceBadge)}</a>
        </div>
        <h1 id="om-hero-title">${c.headline[0]}<br><em>${c.headline[1]}</em></h1>
        <p class="om-intro">${lines(c.intro)}</p>
        <div class="om-hero-actions">
          ${link('/image', c.start, 'om-button om-button-primary')}
          <a href="#om-tools" class="om-button om-button-outline">${c.discover}${arrow}</a>
        </div>
        <div class="om-hero-note">
          ${repositoryLink(c.sourceLink)}
          <a href="#om-source">${c.heroNote}${icon('down')}</a>
        </div>
      </div>
      <div class="om-hero-art"><div class="om-art-grid" aria-hidden="true"></div><div class="om-art-caption"><span class="om-status-dot"></span>${c.preview}<span>01 — 06</span></div><div class="om-bloom-card"><div class="om-card-top"><span>${icon('image')}${c.visualType}</span><span>✦</span></div><img class="om-hero-image" src="${images.bloom}" alt="${escapeHtml(c.prompt)}" width="1536" height="1024" fetchpriority="high"><div class="om-bloom-caption"><span>${c.visual}</span><span>01 / FLOWER STUDIES</span></div></div><div class="om-prompt-float"><span class="om-float-icon">✦</span><div><small>PROMPT</small><p>${c.prompt}</p></div></div><div class="om-music-float"><span class="om-float-top">${icon('music')}${c.soundType}<span>♪</span></span>${wave()}<p>${c.sound}</p></div><div class="om-canvas-float">${icon('nodes')}${c.connected}<span>↗</span></div></div>
    </section>
    <div class="om-capabilities om-container"><p>${c.capabilities}</p><div>${c.tools.map(tool => `<a href="#om-tools" data-tool-shortcut="${tool.id}">${icon(tool.id)}<span>${tool.name}</span></a>`).join('')}<a href="#om-canvas">${icon('nodes')}<span>${c.nav[1]}</span></a></div></div>
    <section class="om-section om-container" id="om-tools" aria-labelledby="om-tools-title"><div class="om-section-heading"><p class="om-eyebrow">${c.toolsEyebrow}</p><h2 id="om-tools-title">${c.toolsTitle}</h2><p>${c.toolsIntro}</p></div><div class="om-tools-tabs" role="tablist" aria-label="${c.nav[0]}">${c.tools.map(tool => `<button type="button" role="tab" id="om-tab-${tool.id}" aria-controls="om-panel-${tool.id}" aria-selected="${tool.id === 'image'}" tabindex="${tool.id === 'image' ? 0 : -1}" data-tool="${tool.id}">${icon(tool.id)}${tool.name}</button>`).join('')}</div><div class="om-tools-panels">${c.tools.map(tool => `<div class="om-tool-panel" id="om-panel-${tool.id}" role="tabpanel" tabindex="0" aria-labelledby="om-tab-${tool.id}" ${tool.id === 'image' ? '' : 'hidden'}><div class="om-tool-copy"><span class="om-eyebrow">${tool.label}</span><h3>${tool.title}</h3><p>${tool.description}</p><ul>${tool.points.map(point => `<li>${icon('check')}${point}</li>`).join('')}</ul>${link(tool.path, c.toolAction, 'om-button om-button-outline')}</div><div class="om-tool-visual">${renderToolVisual(tool, c, images)}<span class="om-demo-note">${c.preview}</span></div></div>`).join('')}</div><p class="om-availability">${c.available}</p></section>
    <section class="om-canvas-section" id="om-canvas" aria-labelledby="om-canvas-title"><div class="om-container om-canvas-layout"><div class="om-canvas-copy"><p class="om-eyebrow">${c.canvasEyebrow}</p><h2 id="om-canvas-title">${c.canvasTitle[0]}<br><em>${c.canvasTitle[1]}</em></h2><p>${c.canvasIntro}</p><ul>${c.canvasPoints.map(point => `<li>${icon('check')}${point}</li>`).join('')}</ul>${link('/projects', c.canvasAction, 'om-button om-button-primary')}</div><div class="om-canvas-demo"><div class="om-canvas-toolbar">${icon('nodes')}<span>${c.canvasLabel}</span><span class="om-avatars" aria-hidden="true"><i>J</i><i>M</i><i>+</i></span></div><div class="om-canvas-board"><svg class="om-connections" viewBox="0 0 620 400" preserveAspectRatio="none" aria-hidden="true"><path d="M155 190 C200 190 170 160 225 160M395 160C445 160 400 80 460 80M395 160C445 160 405 305 455 305"/><circle cx="155" cy="190" r="4"/><circle cx="225" cy="160" r="4"/><circle cx="395" cy="160" r="4"/><circle cx="460" cy="80" r="4"/><circle cx="455" cy="305" r="4"/></svg><div class="om-node om-note-node"><span>${icon('chat')}${c.nodeText}</span><p>${lines(c.nodeTextBody)}</p><i>✦ AMBER GARDEN</i></div><div class="om-node om-image-node"><span>${icon('image')}${c.nodeImage}</span><img src="${images.bloom}" alt="${escapeHtml(c.visual)}" loading="lazy" width="1536" height="1024"><small>01 / VISUAL STUDY</small></div><div class="om-node om-video-node"><span>${icon('video')}${c.nodeVideo}</span><img src="${images.flight}" alt="" loading="lazy" width="1152" height="768"><div class="om-mini-film" aria-hidden="true">▸ ━━━━━━━</div></div><div class="om-node om-audio-node"><span>${icon('music')}${c.nodeMusic}</span>${wave()}</div><span class="om-canvas-cursor" aria-hidden="true">↖ OpenFlower</span></div><div class="om-canvas-bottom"><span>${c.canvasCaption}</span><span>− &nbsp; 100% &nbsp; ＋</span></div></div></div></section>
    <section class="om-section om-container" id="om-scenes" aria-labelledby="om-scenes-title"><div class="om-section-heading"><p class="om-eyebrow">${c.scenesEyebrow}</p><h2 id="om-scenes-title">${c.scenesTitle}</h2></div><div class="om-scenes">${c.scenes.map((scene, i) => `<a class="om-scene om-scene-${i}" href="${scene.link}" data-app-link><div class="om-scene-visual" aria-hidden="true">${i === 0 ? '<div class="om-poster"><span>FLOWER<br>STUDIES.</span><i>FORM / 001</i></div><div class="om-poster-disc"></div>' : i === 1 ? `<div class="om-scene-film"><img src="${images.flight}" alt="" loading="lazy" width="1152" height="768"><span>THE AMBER GARDEN</span><i>SCENE 01 &nbsp; / &nbsp; TAKE 01</i></div>` : `<div class="om-scene-record"><span>FEEL<br>THE FORM.</span>${wave()}<i>SOUND STUDY / 03</i></div>`}</div><div class="om-scene-copy"><span class="om-eyebrow">0${i + 1} / ${scene.tags}</span><h3>${scene.name}${arrow}</h3><p>${scene.desc}</p></div></a>`).join('')}</div></section>
    <section class="om-section om-workspace-section om-container" aria-labelledby="om-workspace-title"><div class="om-section-heading"><p class="om-eyebrow">${c.workspaceEyebrow}</p><h2 id="om-workspace-title">${c.workspaceTitle}</h2><p>${c.workspaceIntro}</p></div><div class="om-workspace-grid">${c.workspace.map(item => `<article>${icon(item.icon)}<h3>${item.title}</h3><p>${item.text}</p>${link(item.link, item.action)}</article>`).join('')}</div></section>
    ${renderSource(c)}
    <section class="om-faq om-container" aria-labelledby="om-faq-title"><h2 id="om-faq-title">${c.faqTitle}</h2><div>${c.faqs.map(([question, answer]) => `<details><summary>${question}<span aria-hidden="true">+</span></summary><p>${answer}</p></details>`).join('')}</div></section>
    <section class="om-final om-container"><span class="om-final-mark" aria-hidden="true">✦</span><p class="om-eyebrow">MAKE SOMETHING THAT'S YOU.</p><h2>${c.finalTitle}</h2><p>${c.finalIntro}</p>${link('/image', c.start, 'om-button om-button-primary')}</section>
  `;
}
