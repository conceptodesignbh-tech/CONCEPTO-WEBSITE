import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { assetResponse, createApp } from '../backend/app.mjs';
import { frontend, contentFile, types, templateNames } from './files.mjs';

async function serveAsset(pathname, request) {
  if (!types[extname(pathname)] || !/^\/(?:assets\/)?[\w.-]+\.[\w]+$/.test(pathname)) {
    return new Response('Not found', { status: 404 });
  }
  try {
    const bytes = await readFile(new URL(pathname.slice(1), frontend));
    return assetResponse(bytes, types[extname(pathname)], request);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return new Response('Not found', { status: 404 });
  }
}

const port = Number(process.env.PORT ?? 3000);
createServer(async (incoming, outgoing) => {
  try {
    const [json, ...pages] = await Promise.all([
      readFile(contentFile, 'utf8'),
      ...templateNames.map(name => readFile(new URL(name + '.html', frontend), 'utf8')),
    ]);
    const templates = Object.fromEntries(templateNames.map((name, index) => [name, pages[index]]));
    const fetch = createApp(JSON.parse(json), templates, serveAsset);
    const url = new URL('http://localhost:' + port);
    url.pathname = incoming.url.split('?')[0];
    const response = await fetch(new Request(url, { method: incoming.method, headers: incoming.headers }));
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500).end('Internal server error');
  }
}).listen(port, '127.0.0.1', () => console.log('Concepto running at http://localhost:' + port));
