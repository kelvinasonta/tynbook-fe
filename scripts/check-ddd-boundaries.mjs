import fs from 'node:fs';
import path from 'node:path';

const SRC_ROOT = path.resolve(import.meta.dirname, '../src');

const FORBIDDEN_LEGACY_DIRS = ['pages', 'components', 'features', 'context', 'lib'];

function walkTsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const violations = [];

// 1. Ensure no legacy flat directories creep back in
for (const legacy of FORBIDDEN_LEGACY_DIRS) {
  if (fs.existsSync(path.join(SRC_ROOT, legacy))) {
    violations.push(`Legacy directory still exists: src/${legacy}`);
  }
}

// 2. Enforce strict boundary: src/shared/* MUST NEVER import from @modules/* or @app/*
const sharedFiles = walkTsFiles(path.join(SRC_ROOT, 'shared'));
const importRegex = /\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

for (const file of sharedFiles) {
  const rel = path.relative(SRC_ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const spec = match[1];
    if (spec.startsWith('@modules/') || spec.startsWith('@app/') || spec.includes('/modules/') || spec.includes('/app/')) {
      violations.push(`Boundary violation in ${rel}: shared layer must not import "${spec}"`);
    }
  }
}

if (violations.length > 0) {
  console.error('Frontend DDD boundary check FAILED:');
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  process.exit(1);
}

console.log(`Frontend DDD boundary check passed (${sharedFiles.length} shared files verified, 0 legacy directories).`);
