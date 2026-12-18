import { icon, proLink } from './elements.mjs';
import { directory, showcase, toolCount } from './pro-showcase.mjs';

function storyboard(c, frames) {
  return `<section class="om-pro-section om-container" id="om-storyboard" tabindex="-1" aria-labelledby="om-story-title">
    <div class="om-section-heading">
      <p class="om-eyebrow">02 / ${c.storyboard}</p>
      <h2 id="om-story-title">${c.storyTitle}</h2>
      <p>${c.storyBody}</p>
    </div>
    <fieldset class="om-story" aria-label="${c.choose}">
      <div class="om-story-head"><strong>${c.project}</strong><span>${c.demo}</span></div>
      ${c.shots.map(([name, caption], i) => `
        <input type="radio" name="om-shot" id="om-shot-${i}" class="om-shot-radio" ${i === 0 ? 'checked' : ''}>
        <label for="om-shot-${i}" class="om-shot">
          <img src="${frames[i]}" width="120" height="80" alt="" loading="lazy">
          <span><strong>0${i+1} &nbsp; ${name}</strong><span>${caption}</span></span>
        </label>
        <div class="om-still" aria-hidden="true">
          <img src="${frames[i]}" alt="" width="1152" height="768" loading="lazy">
          <span>SHOT 0${i+1} &nbsp; / &nbsp; 03</span>
        </div>`).join('')}
    </fieldset>
  </section>`;
}

export function renderPro(c, images, locale) {
  const frames = [images.wind, images.petal, images.blue];
  return `<section class="om-pro-hero" aria-labelledby="om-hero-title">
    <img src="${images.blue}" alt="${c.still}" width="1536" height="1024" fetchpriority="high">
    <div class="om-container">
      <p class="om-edition-name">${icon('film')}OpenFlower Pro</p>
      <h1 id="om-hero-title">${c.headline[0]}<br><em>${c.headline[1]}</em></h1>
      <p class="om-intro">${c.intro}</p>
      <div class="om-hero-actions">
        ${proLink(c.enter)}
        <a href="#om-recording" class="om-button om-button-outline">${icon('video')}${c.watch}</a>
      </div>
      <nav class="om-pro-links" aria-label="${c.tour}">
        <a href="#om-showcase">${c.gallery}</a>
        <a href="#om-storyboard">${c.discover}</a>
        <a href="#om-directory">${c.browse.replace('{count}', toolCount)}</a>
      </nav>
    </div>
  </section>
  ${showcase(c, images, locale)}
  ${storyboard(c, frames)}
  <section class="om-pro-section om-pro-edit om-container" id="om-recording" tabindex="-1" aria-labelledby="om-edit-title">
    <div class="om-section-heading">
      <p class="om-eyebrow">03 / ${c.edit}</p>
      <h2 id="om-edit-title">${c.editTitle}</h2>
    </div>
    <figure class="om-recording">
      <video controls playsinline preload="none" poster="${images.sequence}" width="1440" height="844"
        aria-labelledby="om-edit-title" aria-describedby="om-edit-steps" src="${images.recording}"></video>
      <figcaption>${icon('film')}${c.project}<span>${c.recording}</span></figcaption>
    </figure>
    <div id="om-edit-steps">${c.steps.map(([label, body]) => `<h3>${label}</h3><p>${body}</p>`).join('')}</div>
  </section>
  ${directory(c, locale)}
  <section class="om-final om-container">
    <h2>${c.final}</h2>
    <div class="om-hero-actions">${proLink(c.enter)}${proLink(c.pricing, 'om-button om-button-outline', '/pricing')}</div>
  </section>`;
}
