// Shared by the tests: where the repository is, and temporary folders that are gone when the test file ends.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const made = [];
export const tempDir = (prefix = 'archteller-test-') => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  made.push(dir);
  return dir;
};
// A folder that a program still holds (Windows) stays behind; it must not fail the tests.
process.on('exit', () => made.forEach((dir) => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* left to the system */ } }));
