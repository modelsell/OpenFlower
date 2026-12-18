import { readFileSync } from 'node:fs';

export function licenseAssets() {
  return {
    name: 'openflower-license-assets',
    generateBundle() {
      for (const name of ['LICENSE', 'LICENSE.en', 'NOTICE']) {
        this.emitFile({
          type: 'asset',
          fileName: `${name}.txt`,
          source: readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8'),
        });
      }
    },
  };
}
