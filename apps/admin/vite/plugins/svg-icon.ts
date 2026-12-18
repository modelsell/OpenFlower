import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { optimize } from 'svgo'

const virtualId = 'virtual:svg-icons-register'

// All input is checked-in artwork. Avoid the retired svg-baker dependency tree.
export default function createSvgIcon(isBuild: boolean): Plugin {
  const directory = path.resolve(process.cwd(), 'src/assets/icons')
  function symbols(folder = directory): string {
    return readdirSync(folder, { withFileTypes: true }).map((entry) => {
      const file = path.join(folder, entry.name)
      if (entry.isDirectory()) return symbols(file)
      if (!entry.name.endsWith('.svg')) return ''
      const id = `icon-${path.relative(directory, file).replace(/\\/g, '/').replace(/\.svg$/, '').replaceAll('/', '-')}`
      const source = readFileSync(file, 'utf8')
      const svg = isBuild ? optimize(source, { path: file }).data : source
      return svg.replace(/<\?xml[^>]*\?>|<!DOCTYPE[^>]*>/g, '')
        .replace(/<svg\b([^>]*)>/, (_, attributes) => `<symbol${attributes.replace(/\s(?:id|xmlns|width|height)="[^"]*"/g, '')} id="${id}">`)
        .replace(/<\/svg>\s*$/, '</symbol>')
    }).join('')
  }
  return {
    name: 'openflower-svg-icons',
    resolveId(id) { if (id === virtualId) return '\0' + virtualId },
    load(id) {
      if (id !== '\0' + virtualId) return
      const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${symbols()}</svg>`
      return `document.body.insertAdjacentHTML('afterbegin', ${JSON.stringify(sprite)});`
    },
    configureServer(server) {
      server.watcher.add(directory)
      server.watcher.on('all', (_, file) => {
        if (!file.startsWith(directory + path.sep) || !file.endsWith('.svg')) return
        const module = server.moduleGraph.getModuleById('\0' + virtualId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}
