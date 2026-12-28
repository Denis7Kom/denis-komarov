// the site at the same path and with the same compression as on GitHub Pages
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };

export async function serve() {
  const server = createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (!pathname.startsWith('/denis-komarov/')) throw new Error('outside the site');
      const path = normalize(pathname.slice('/denis-komarov'.length) + (pathname.endsWith('/') ? 'index.html' : ''));
      const type = TYPES[extname(path)];
      if (!type) throw new Error('not a page file');
      const data = await readFile(join(ROOT, path));
      const pack = !/^(image|font)/.test(type);
      response.writeHead(200, { 'content-type': pack ? `${type}; charset=utf-8` : type, 'cache-control': 'max-age=600', ...(pack && { 'content-encoding': 'gzip' }) });
      response.end(pack ? gzipSync(data) : data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return { url: `http://localhost:${server.address().port}/denis-komarov/`, close: () => server.close() };
}
