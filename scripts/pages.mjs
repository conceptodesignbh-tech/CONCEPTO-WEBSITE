// Exports the site as static files for GitHub Pages, served from a sub-path such as /CONCEPTO-WEBSITE/.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createApp } from '../backend/app.mjs';
import { frontend, contentFile, templateNames } from './files.mjs';

const base = (process.env.BASE_PATH ?? '/CONCEPTO-WEBSITE').replace(/\/+$/, '');
const output = new URL('../dist/pages/', import.meta.url);
const content = JSON.parse(await readFile(contentFile, 'utf8'));
const templates = Object.fromEntries(await Promise.all(templateNames.map(async name =>
  [name, await readFile(new URL(name + '.html', frontend), 'utf8')])));
const app = createApp(content, templates, () => new Response('Not found', { status: 404 }));

const routes = [
  '/', '/portfolio', '/services', '/catalogue', '/about', '/contact',
  ...Object.keys(content.categories).map(id => '/portfolio/' + id),
  ...content.projects.map(({ id }) => '/portfolio/project/' + id),
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const route of routes) {
  const response = await app(new Request('http://localhost' + route));
  if (!response.ok) throw new Error('Could not export ' + route + ': ' + response.status);
  // Root-relative links need the repository name in front of them.
  const html = (await response.text()).replace(/\b(href|src|poster)="\/(?!\/)/g, `$1="${base}/`);
  const folder = new URL('.' + route.replace(/\/?$/, '/'), output);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder), html);
}
for (const name of ['styles.css', 'site.js', 'assets']) {
  await cp(new URL(name, frontend), new URL(name, output), { recursive: true });
}
await writeFile(new URL('404.html', output),
  `<!doctype html><meta charset="utf-8"><title>Page not found | Concepto</title><p>Page not found. <a href="${base}/">Go to the Concepto homepage</a>.</p>`);
console.log('Exported ' + routes.length + ' pages to dist/pages');
