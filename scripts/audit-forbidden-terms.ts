import fs from 'node:fs';
import path from 'node:path';

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  let results: string[] = [];
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (!['node_modules', '.turbo', 'dist', '.wrangler', 'design-references', 'src-tauri'].includes(file)) {
        results = results.concat(walk(full));
      }
    } else if (/\.(tsx?|html|css|json)$/.test(file)) {
      results.push(full);
    }
  }
  return results;
}

const appFiles = [...walk('apps/web-pwa'), ...walk('apps/admin-console'), ...walk('apps/inspector-app')];
const forbidden = /\b(Eid|Cloudflare|Durable Object|Miniflare|Saga)\b|ঈদ|by Bangladesh Railway Official/gi;

console.log('--- Forbidden Terms Audit in Apps ---');
let hits = 0;
for (const f of appFiles) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    const m = line.match(forbidden);
    if (m) {
      console.log(`${f}:${idx + 1}: ${m.join(', ')} -> ${line.trim().slice(0, 120)}`);
      hits++;
    }
  });
}
console.log(`Total hits: ${hits}`);
