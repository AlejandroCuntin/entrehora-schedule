import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32') process.exit(0);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'node_modules', 'electron', 'dist');
const electronExe = path.join(distDir, 'electron.exe');
const entrehoraExe = path.join(distDir, 'entrehora.exe');
const iconPath = path.join(root, 'assets', 'identidad', 'entrehora', 'entrehora.ico');
const rceditExe = path.join(root, 'node_modules', 'rcedit', 'bin', 'rcedit-x64.exe');

if (!fs.existsSync(electronExe) || !fs.existsSync(iconPath) || !fs.existsSync(rceditExe)) {
  process.exit(0);
}

try {
  fs.copyFileSync(electronExe, entrehoraExe);
  execFileSync(rceditExe, [
    entrehoraExe,
    '--set-icon', iconPath,
    '--set-version-string', 'ProductName', 'Entrehora',
    '--set-version-string', 'FileDescription', 'Entrehora',
  ], { stdio: 'ignore' });
} catch (error) {
  console.warn('No se pudo preparar entrehora.exe (puede estar en ejecución):', error.message);
}
