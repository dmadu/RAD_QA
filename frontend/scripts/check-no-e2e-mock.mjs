// Fails if the e2e auth mock marker is present in the production build.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const MARKER = 'RAD_E2E_AUTH_MOCK_MODULE_v1';
const dir = process.argv[2] ?? 'dist';

if (!existsSync(dir)) {
  console.error(`check-no-e2e-mock: ${dir} not found; run npm run build first.`);
  process.exit(1);
}

const hits = [];
const walk = (d) => {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|mjs|html|map)$/.test(name) && readFileSync(p, 'utf8').includes(MARKER)) hits.push(p);
  }
};
walk(dir);

if (hits.length > 0) {
  console.error(`check-no-e2e-mock: e2e auth mock found in production build:\n${hits.join('\n')}`);
  process.exit(1);
}
console.log(`check-no-e2e-mock: OK, no e2e mock code in ${dir}.`);
