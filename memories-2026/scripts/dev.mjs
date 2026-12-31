import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

function readEnvFile() {
  try {
    return Object.fromEntries(readFileSync(resolve(root, '.env.local'), 'utf8').split(/\r?\n/).flatMap(line => {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      return match ? [[match[1], match[2].replace(/^['"]|['"]$/g, '')]] : [];
    }));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

const env = { ...readEnvFile(), ...process.env };
const mimeTypes = { '.css':'text/css', '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.mp3':'audio/mpeg', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp' };
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (pathname === '/supabase-config.js') {
    response.writeHead(200, { 'Content-Type':'text/javascript; charset=utf-8', 'Cache-Control':'no-store' });
    response.end(`window.SUPABASE_CONFIG = ${JSON.stringify({url:env.VITE_SUPABASE_URL || '', publishableKey:env.VITE_SUPABASE_PUBLISHABLE_KEY || ''})};\n`);
    return;
  }
  const relativePath = pathname === '/' ? 'index.html' : pathname.slice(1);
  const file = resolve(root, relativePath);
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    if (!statSync(file).isFile()) throw new Error('Not a file');
  } catch {
    response.writeHead(404).end('Not found');
    return;
  }
  response.writeHead(200, { 'Content-Type':`${mimeTypes[extname(file).toLowerCase()] || 'application/octet-stream'}; charset=utf-8` });
  createReadStream(file).pipe(response);
});

const port = Number(process.env.PORT || 5173);
server.listen(port, '127.0.0.1', () => console.log(`Memories app running at http://127.0.0.1:${port}/`));
