import { readFile, readdir, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { frontend, contentFile, types, templateNames } from './files.mjs';

const content = JSON.parse(await readFile(contentFile, 'utf8'));
const templates = Object.fromEntries(await Promise.all(templateNames.map(async name =>
  [name, await readFile(new URL(name + '.html', frontend), 'utf8')])));
const app = await readFile(new URL('../backend/app.mjs', import.meta.url), 'utf8');
const assets = {};
const staticFiles = ['styles.css', 'site.js', ...(await readdir(new URL('assets/', frontend))).map(name => 'assets/' + name)];
for (const name of staticFiles) {
  const mimeType = types[extname(name)];
  if (!mimeType) throw new Error('Missing media type for ' + name);
  assets['/' + name] = [mimeType, (await readFile(new URL(name, frontend))).toString('base64')];
}

const output = new URL('../dist/server/', import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL('index.js', output), app + '\n' +
  'const assets = ' + JSON.stringify(assets) + '\n' +
  'const content = ' + JSON.stringify(content) + '\n' +
  'const templates = ' + JSON.stringify(templates) + '\n' +
  `function serveAsset(pathname, request) {
  const asset = assets[pathname];
  if (!asset) return new Response('Not found', { status: 404 });
  const [type, base64] = asset;
  const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
  return assetResponse(bytes, type, request);
}
export default { fetch: createApp(content, templates, serveAsset) };
`);

const metadata = new URL('../dist/.openai/', import.meta.url);
await mkdir(metadata, { recursive: true });
await copyFile(new URL('../.openai/hosting.json', import.meta.url), new URL('hosting.json', metadata));
