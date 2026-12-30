// True when the module at `url` is the script Node was started with. Both sides are resolved to real paths:
// Node resolves the entry script's symlinks in import.meta.url but not in process.argv[1], so a plain comparison
// fails through a symlinked install (and the command would then do nothing and exit 0), and on Windows separators.
import { mkdirSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const isMain = (url) => {
  try { return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url)); } catch { return false; }
};

// The folder a command writes to, made when it is not there. A path that cannot be a folder gets a message, not a system error.
export const makeDir = (dir) => {
  try { mkdirSync(dir, { recursive: true }); } catch (e) {
    const why = { EEXIST: 'it is a file', ENOTDIR: 'a part of the path is a file' }[e.code] ?? e.message;
    throw new Error(`Cannot write to the folder ${dir}: ${why}. Fix: give the path of a new folder or of one you can write to`);
  }
};
