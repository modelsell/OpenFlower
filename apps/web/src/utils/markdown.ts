import type { MarkdownIt } from 'markdown-it'

/** Keep model-generated links isolated from the workspace that opened them. */
export function externalLinks(md: MarkdownIt) {
  const render = md.renderer.rules.link_open
  md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
    tokens[index].attrSet('target', '_blank')
    tokens[index].attrSet('rel', 'noopener')
    return render
      ? render(tokens, index, options, env, renderer)
      : renderer.renderToken(tokens, index, options)
  }
}
