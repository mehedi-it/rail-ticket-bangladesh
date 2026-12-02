import fs from 'node:fs';
import path from 'node:path';

function walk(dir: string): string[] {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      if (
        !fullPath.includes('node_modules') &&
        !fullPath.includes('.turbo') &&
        !fullPath.includes('dist') &&
        !fullPath.includes('design-references') &&
        !fullPath.includes('.wrangler')
      ) {
        results = results.concat(walk(fullPath));
      }
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts') || fullPath.endsWith('.html')) {
      results.push(fullPath);
    }
  });
  return results;
}

const files = [...walk('apps'), ...walk('services'), ...walk('packages')];
const pattern = /(https?:\/\/[^\s"'`]+\.(png|jpg|jpeg|svg|webp|gif))|(images\.unsplash\.com)|(upload\.wikimedia\.org)/i;
const violations: Array<{ file: string; match: string }> = [];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const match = content.match(pattern);
  if (match) {
    violations.push({ file, match: match[0] });
  }
}

if (violations.length === 0) {
  console.log(`[AUDIT PASS] Verified ${files.length} source files: ZERO external image links found! 100% local assets.`);
  process.exit(0);
} else {
  console.error('[AUDIT FAIL] Found external image links:', violations);
  process.exit(1);
}
