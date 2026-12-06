const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const original = path.dirname(require('electron'));
const version = require('electron/package.json').version;
const runtime = path.join(process.env.LOCALAPPDATA || require('node:os').tmpdir(), 'Temp', 'opencode', `entrehora-electron-${version}`);
// El runtime de desarrollo puede llevar resources/app y omitir el script de prueba.
// La copia aislada usa default_app, sin modificar la instalación que usa el usuario.
if (!fs.existsSync(path.join(runtime, 'electron.exe'))) {
  fs.cpSync(original, runtime, {
    recursive: true,
    filter: (source) => source !== path.join(original, 'resources', 'app'),
  });
}
const result = spawnSync(path.join(runtime, 'electron.exe'), [path.join(__dirname, 'verify-app.cjs'), ...process.argv.slice(2)], {
  stdio: 'inherit', env: { ...process.env },
});
if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
