import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('admin image model request contract', () => {
  const queueSource = readFileSync(resolve(__dirname, 'queue.service.ts'), 'utf8');

  it('passes the configured model identifier through without a local catalog match', () => {
    expect(queueSource).toContain('const configuredModel = String(body.catalogModel).trim()');
    expect(queueSource).toContain('body.mode = configuredModel');
    expect(queueSource).toContain('body.version = configuredModel');
    expect(queueSource).toContain('body.model = configuredModel');
    expect(queueSource).not.toContain('assertGenericImageRequest(body as any)');
  });

  it('keeps configured Midjourney and Niji identifiers on the legacy draw path', () => {
    expect(queueSource).toContain("configuredModel === 'midjourney' || configuredModel === 'niji'");
    expect(queueSource).toContain("body.mode = configuredModel === 'niji' ? 'niji' : 'v'");
    expect(queueSource).toContain("body.model = configuredModel === 'niji' ? 'NIJI' : 'MJ'");
  });
});
