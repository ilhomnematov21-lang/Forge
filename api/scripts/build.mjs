import { stripTypeScriptTypes } from 'node:module';
import { readFile, mkdir, writeFile, cp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const root = new URL('../../', import.meta.url);
const output = new URL('../dist/', import.meta.url);
await mkdir(output, { recursive: true });
const catalog = await readFile(new URL('lib/exercise-data.ts', root), 'utf8');
await writeFile(new URL('catalog.mjs', output), stripTypeScriptTypes(catalog));
await cp(new URL('../src/', import.meta.url), output, { recursive: true });
const { version } = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
let revision = process.env.VCS_REF;
if (!revision) {
  try { revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(); }
  catch { revision = 'unknown'; }
}
await writeFile(new URL('version.json', output), JSON.stringify({ version, revision }) + '\n');
console.log(`Built Forge API ${version} (${revision})`);
