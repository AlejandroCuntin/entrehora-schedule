// Guarda todo en un único renglon.json + una copia de seguridad diaria, con caché en memoria.
import fs from 'node:fs';
import path from 'node:path';
import { seed } from './seed.js';
import { normalizeAgenda } from './agenda-data.js';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'renglon.json');
    this.backupDir = path.join(dir, 'copias');
    this._data = null;
    this._mtimeMs = -1;
    this._size = -1;
    this._dirEnsured = false;
    this._lastBackupDay = null;
    this._lastBackupHour = null;
    this.backupError = null;
    this._queue = Promise.resolve();
  }

  _syncStat() {
    try {
      const st = fs.statSync(this.file);
      this._mtimeMs = st.mtimeMs;
      this._size = st.size;
    } catch {
      this._mtimeMs = -1;
      this._size = -1;
    }
  }

  loadRef() {
    if (this._data) {
      try {
        const st = fs.statSync(this.file);
        if (st.mtimeMs === this._mtimeMs && st.size === this._size) return this._data;
      } catch {}
    }
    try {
      const parsed = normalizeAgenda(JSON.parse(fs.readFileSync(this.file, 'utf8')));
      this._data = parsed;
      this._syncStat();
      return this._data;
    } catch (e) {
      const missing = e.code === 'ENOENT';
      // Un fallo de permisos o de E/S no demuestra que los datos estén dañados.
      if (e.code && !missing) throw e;
      if (!missing) {
        try { fs.renameSync(this.file, `${this.file}.roto-${Date.now()}`); } catch {}
      }
      const last = this.latestBackup();
      this.recoveredFrom = last?.file ?? null;
      this.recoveryFailed = !last && (!missing || (fs.existsSync(this.backupDir) && this.backupFiles().length > 0));
      const d = last?.data ?? seed();
      this.save(d);
      return this._data;
    }
  }

  load() {
    return structuredClone(this.loadRef());
  }

  update(change) {
    return this._enqueue(async () => {
      const data = normalizeAgenda(await change(this.load()));
      await fs.promises.mkdir(this.dir, { recursive: true });
      this._dirEnsured = true;
      const tmp = `${this.file}.tmp`;
      await fs.promises.writeFile(tmp, JSON.stringify(data), 'utf8');
      await fs.promises.rename(tmp, this.file);
      this._data = data;
      this._syncStat();
      try { await this.backupAsync(); }
      catch (error) {
        this.backupError = error.message;
        console.error('No se pudo crear la copia automática:', error);
      }
      return true;
    });
  }

  _enqueue(work) {
    const operation = this._queue.then(work);
    this._queue = operation.catch(() => {});
    return operation;
  }

  idle() {
    return this._queue;
  }

  save(data) {
    if (!this._dirEnsured) {
      fs.mkdirSync(this.dir, { recursive: true });
      this._dirEnsured = true;
    }
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data), 'utf8');
    fs.renameSync(tmp, this.file);
    this._data = structuredClone(data);
    this._syncStat();
    try {
      this.backup();
    } catch (error) {
      console.error('No se pudo crear la copia automática de Entrehora:', error);
    }
    return true;
  }

  backup() {
    const dStr = today();
    if (this._lastBackupDay === dStr) return;
    const f = path.join(this.backupDir, `renglon-${dStr}.json`);
    if (fs.existsSync(f)) {
      this._lastBackupDay = dStr;
      return;
    }
    fs.mkdirSync(this.backupDir, { recursive: true });
    fs.copyFileSync(this.file, f);
    this._lastBackupDay = dStr;
    for (const old of this.expiredBackups()) fs.unlinkSync(path.join(this.backupDir, old));
  }

  async backupAsync() {
    const now = new Date();
    const day = today();
    const hour = `${day}-${now.getHours()}`;
    await fs.promises.mkdir(this.backupDir, { recursive: true });
    const daily = path.join(this.backupDir, `renglon-${day}.json`);
    const tmp = `${daily}.tmp`;
    await fs.promises.copyFile(this.file, tmp);
    await fs.promises.rename(tmp, daily);
    if (hour !== this._lastBackupHour) {
      const files = await fs.promises.readdir(this.backupDir);
      const alreadyExists = files.some((name) => {
        const stamp = new RegExp(`^renglon-${day}-auto-(\\d+)\\.json$`).exec(name)?.[1];
        return stamp && new Date(Number(stamp)).getHours() === now.getHours();
      });
      if (!alreadyExists) await fs.promises.copyFile(this.file, path.join(this.backupDir, `renglon-${day}-auto-${Date.now()}.json`));
      for (const name of this.expiredBackups()) await fs.promises.unlink(path.join(this.backupDir, name));
      this._lastBackupHour = hour;
    }
    this.backupError = null;
  }

  expiredBackups() {
    const files = this.backupFiles();
    const groups = [
      [files.filter((name) => /^renglon-\d{4}-\d{2}-\d{2}\.json$/.test(name)), 30],
      [files.filter((name) => name.includes('-auto-')), 48],
      [files.filter((name) => name.includes('-manual-')), 20],
      [files.filter((name) => name.includes('-antes-de-')), 20],
    ];
    return groups.flatMap(([names, keep]) => names.slice(keep));
  }

  async createBackup(reason = 'manual') {
    if (!['manual', 'antes-de-importar', 'antes-de-restaurar', 'antes-de-limpiar'].includes(reason)) throw new Error('Tipo de copia no válido.');
    return this._enqueue(async () => {
      const snapshot = JSON.stringify(this.load());
      await fs.promises.mkdir(this.backupDir, { recursive: true });
      let stamp = Date.now();
      let name;
      for (;;) {
        name = `renglon-${today()}-${reason}-${stamp}.json`;
        try {
          await fs.promises.writeFile(path.join(this.backupDir, name), snapshot, { flag: 'wx' });
          break;
        } catch (error) {
          if (error.code !== 'EEXIST') throw error;
          stamp++;
        }
      }
      for (const expired of this.expiredBackups()) await fs.promises.unlink(path.join(this.backupDir, expired));
      this.backupError = null;
      return name;
    });
  }

  readBackup(name) {
    if (typeof name !== 'string' || !this.backupFiles().includes(name)) throw new Error('No se encuentra la copia.');
    return normalizeAgenda(JSON.parse(fs.readFileSync(path.join(this.backupDir, name), 'utf8')));
  }

  listBackups() {
    if (!fs.existsSync(this.backupDir)) return [];
    return this.backupFiles().map((name) => {
      const file = path.join(this.backupDir, name);
      const { mtimeMs, size } = fs.statSync(file);
      return { name, modified: mtimeMs, size };
    }).sort((a, b) => b.modified - a.modified);
  }

  backupFiles() {
    const sortKey = (name) => {
      const stem = name.slice('renglon-'.length, -'.json'.length);
      const date = stem.slice(0, 10);
      const stamp = /-(\d+)$/.exec(stem.slice(10))?.[1] || '0';
      return `${date}-${stamp}`;
    };
    return fs.readdirSync(this.backupDir).filter((name) => /^renglon-\d{4}-\d{2}-\d{2}(?:-(?:auto|manual|antes-de-importar|antes-de-restaurar|antes-de-limpiar)-\d+)?\.json$/.test(name))
      .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  }

  latestBackup() {
    if (!fs.existsSync(this.backupDir)) return null;
    for (const { name } of this.listBackups()) {
      const file = path.join(this.backupDir, name);
      try {
        return { file, data: normalizeAgenda(JSON.parse(fs.readFileSync(file, 'utf8'))) };
      } catch {
        // Una copia dañada no debe impedir leer una anterior.
      }
    }
    return null;
  }

  backupBeforeImport() {
    fs.mkdirSync(this.backupDir, { recursive: true });
    const file = path.join(this.backupDir, `renglon-${today()}-antes-de-importar-${Date.now()}.json`);
    fs.writeFileSync(file, JSON.stringify(this.load()), { encoding: 'utf8', flag: 'wx' });
    return file;
  }
}
