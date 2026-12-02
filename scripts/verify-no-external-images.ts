import fs from 'fs';
import path from 'path';

function scan(dir: string, found: string[] = []): string[] {
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', 'dist', '.wrangler', '.next', 'design-references'].includes(entry.name)) {
        scan(full, found);
      }
    } else if (/\.(tsx?|jsx?|html|css)$/.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      const matches = content.match(/https?:\/\/[^\s'"`>]+\.(png|jpg|jpeg|svg|webp|gif)/gi);
      if (matches) {
        found.push(`${full}: ${matches.join(', ')}`);
      }
    }
  }
  return found;
}

const apps = scan('apps');
const services = scan('services');
const packages = scan('packages');
const all = [...apps, ...services, ...packages];

if (all.length > 0) {
  console.error('[FAIL] Found external image references in source code:');
  all.forEach((item) => console.error(item));
  process.exit(1);
} else {
  console.log('[PASS] 100% Zero external image references found across all apps, services, and packages!');
}
