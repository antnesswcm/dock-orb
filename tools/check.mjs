import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
for (const directory of ['src', 'demo', 'tests', 'tools']) {
  const entries = await readdir(new URL(directory + '/', root), { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.mjs')) continue;
    const result = spawnSync(
      process.execPath,
      ['--check', fileURLToPath(new URL(directory + '/' + entry.name, root))],
      { stdio: 'inherit' },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}
console.log('All maintained modules pass syntax checks.');
