import { readFileSync } from 'fs';
import { resolve } from 'path';
import { compile } from 'handlebars';
import type { Express } from 'express';

/** Only templates shipped with the application may be compiled. */
export function registerAccountPages(server: Express) {
  const directory = resolve('templates/pages');
  const pages = new Map(['registerSuccess', 'registerError'].map(name => {
    const path = resolve(directory, name + '.hbs');
    return [path, compile(readFileSync(path, 'utf8'))] as const;
  }));
  server.set('views', directory);
  server.engine('hbs', (path, locals, done) => {
    const page = pages.get(resolve(path));
    if (!page) return done(new Error('Unknown account page'));
    try {
      const view = locals as { data?: Record<string, unknown> };
      done(null, page({ data: view.data || {} }));
    } catch (error) {
      done(error as Error);
    }
  });
  server.set('view engine', 'hbs');
}
