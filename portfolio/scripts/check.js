import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

for (const directory of ['src', 'public', 'test', 'scripts']) {
  const entries = readdirSync(directory, { withFileTypes: true, recursive: true });
  for (const entry of entries.filter((item) => item.isFile() && item.name.endsWith('.js'))) {
    const result = spawnSync(process.execPath, ['--check', join(entry.parentPath, entry.name)], {
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}
