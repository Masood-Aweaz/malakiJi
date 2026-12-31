import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');

function readEnvFile(path) {
  try {
    return Object.fromEntries(readFileSync(path, 'utf8').split(/\r?\n/).flatMap(line => {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match) return [];
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      return [[match[1], value]];
    }));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

const values = { ...readEnvFile(resolve(root, '.env.local')), ...process.env };
const config = {
  url: values.VITE_SUPABASE_URL || '',
  publishableKey: values.VITE_SUPABASE_PUBLISHABLE_KEY || ''
};

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of ['index.html', 'admin.html', 'admin.css', 'site.js', 'admin.js', 'supabase-client.js']) {
  cpSync(resolve(root, file), resolve(output, file));
}
cpSync(resolve(root, 'assets'), resolve(output, 'assets'), { recursive: true });
writeFileSync(resolve(output, 'supabase-config.js'), `window.SUPABASE_CONFIG = ${JSON.stringify(config)};\n`);
console.log('Built the static site in dist/.');
