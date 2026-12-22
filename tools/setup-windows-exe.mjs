import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32') process.exit(0);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'node_modules', 'electron', 'dist');
const electronExe = path.join(distDir, 'electron.exe');
const koraExe = path.join(distDir, 'kora.exe');
const legacyExe = path.join(distDir, 'entrehora.exe');
const iconPath = path.join(root, 'assets', 'identidad', 'kora', 'kora.ico');
const rceditExe = path.join(root, 'node_modules', 'rcedit', 'bin', 'rcedit-x64.exe');

if (!fs.existsSync(electronExe) || !fs.existsSync(iconPath) || !fs.existsSync(rceditExe)) {
  process.exit(0);
}

try {
  fs.copyFileSync(electronExe, koraExe);
  execFileSync(rceditExe, [
    koraExe,
    '--set-icon', iconPath,
    '--set-version-string', 'ProductName', 'Kora',
    '--set-version-string', 'FileDescription', 'Kora',
  ], { stdio: 'ignore' });
  try {
    if (fs.existsSync(legacyExe)) fs.unlinkSync(legacyExe);
  } catch {}
} catch (error) {
  console.warn('No se pudo preparar kora.exe (puede estar en ejecución):', error.message);
}
