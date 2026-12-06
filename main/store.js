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
    const operation = this._queue.then(async () => {
      const data = normalizeAgenda(await change(this.load()));
      await fs.promises.mkdir(this.dir, { recursive: true });
      this._dirEnsured = true;
      const tmp = `${this.file}.tmp`;
      await fs.promises.writeFile(tmp, JSON.stringify(data), 'utf8');
      await fs.promises.rename(tmp, this.file);
      this._data = data;
      this._syncStat();
      try { this.backup(); }
      catch (error) {
        this.backupError = error.message;
        console.error('No se pudo crear la copia automática:', error);
      }
      return true;
    });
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
    const all = this.backupFiles();
    for (const old of all.slice(30)) fs.unlinkSync(path.join(this.backupDir, old));
  }

  backupFiles() {
    const sortKey = (name) => {
      const [date, beforeImport] = name.slice('renglon-'.length, -'.json'.length).split('-antes-de-importar-');
      return `${date}-${beforeImport || '0'}`;
    };
    return fs.readdirSync(this.backupDir).filter((name) => /^renglon-\d{4}-\d{2}-\d{2}(?:-antes-de-importar-\d+)?\.json$/.test(name))
      .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  }

  latestBackup() {
    if (!fs.existsSync(this.backupDir)) return null;
    for (const name of this.backupFiles()) {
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
