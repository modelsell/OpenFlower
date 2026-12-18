import DOMPurify from 'dompurify';

/** Keep rich text, SVG captchas and KaTeX MathML; strip executable content. */
export function sanitizeHtml(value) {
  return DOMPurify.sanitize(String(value ?? ''), {
    USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['srcdoc'],
    ADD_ATTR: ['target'],
  });
}

function render(element, binding) {
  element.innerHTML = sanitizeHtml(binding.value);
  for (const link of element.querySelectorAll('a[target="_blank"]')) {
    link.setAttribute('rel', 'noopener noreferrer');
  }
}

export const safeHtmlDirective = {
  beforeMount: render,
  updated(element, binding) {
    if (binding.value !== binding.oldValue) render(element, binding);
  },
};
