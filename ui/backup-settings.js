export function setupBackupSettings({ flush, acceptData, toast, runExclusive }) {
  const $ = (selector) => document.querySelector(selector);
  const api = window.renglon.backup;
  const dialog = $('#backupDialog');
  let previewRequest = 0;
  let listRequest = 0;
  let currentName = null;

  async function refresh() {
    const statusEl = $('#backupStatus');
    const folderEl = $('#backupFolder');
    if (statusEl) statusEl.textContent = 'Consultando copias…';
    try {
      const { copies, error, folder } = await api.list();
      if (folderEl) folderEl.textContent = folder;
      if (statusEl) {
        statusEl.textContent = error ? 'La copia automática ha fallado. Crea una copia manual e inténtalo de nuevo.'
          : copies.length ? `Última copia: ${new Date(copies[0].modified).toLocaleString('es')}` : 'Todavía no hay copias. Puedes crear una ahora.';
      }
      return copies;
    } catch {
      if (statusEl) statusEl.textContent = 'No se pudieron consultar las copias. Vuelve a abrir Ajustes para reintentar.';
      return [];
    }
  }

  async function preview() {
    const request = ++previewRequest;
    currentName = null;
    if ($('#restoreBackup')) $('#restoreBackup').disabled = true;
    const name = $('#backupSelect')?.value;
    if (!name) {
      if ($('#backupPreview')) $('#backupPreview').textContent = 'No hay copias disponibles.';
      return;
    }
    if ($('#backupPreview')) $('#backupPreview').textContent = 'Leyendo copia…';
    try {
      const info = await api.preview(name);
      if (request !== previewRequest) return;
      currentName = name;
      if ($('#backupPreview')) $('#backupPreview').textContent = `${info.things} elementos y ${info.subjects} categorías. Restaurar reemplaza la agenda actual.`;
      if ($('#restoreBackup')) $('#restoreBackup').disabled = false;
    } catch {
      if (request === previewRequest && $('#backupPreview')) {
        $('#backupPreview').textContent = 'Esta copia está dañada o no es compatible. Elige otra.';
      }
    }
  }

  if ($('#backupSelect')) $('#backupSelect').onchange = preview;
  if ($('#closeBackups')) $('#closeBackups').onclick = () => dialog?.close();
  if ($('#showBackups')) {
    $('#showBackups').onclick = async () => {
      const request = ++listRequest;
      previewRequest++;
      currentName = null;
      $('#backupSelect')?.replaceChildren();
      if ($('#backupPreview')) $('#backupPreview').textContent = 'Consultando copias…';
      if ($('#restoreBackup')) $('#restoreBackup').disabled = true;
      dialog?.showModal();
      const copies = await refresh();
      if (request !== listRequest || !dialog?.open) return;
      for (const copy of copies) {
        const kind = copy.name.includes('-manual-') ? 'Manual' : copy.name.includes('-antes-de-') ? 'Protección' : 'Automática';
        $('#backupSelect')?.add(new Option(`${new Date(copy.modified).toLocaleString('es')} · ${kind}`, copy.name));
      }
      await preview();
    };
  }
  dialog?.addEventListener('close', () => {
    listRequest++;
    previewRequest++;
    currentName = null;
    if ($('#restoreBackup')) $('#restoreBackup').disabled = true;
  });
  if ($('#createBackup')) {
    $('#createBackup').onclick = async () => {
      const button = $('#createBackup');
      button.disabled = true;
      try {
        await runExclusive(async () => {
          if (!await flush()) return;
          await api.create('manual');
          toast('Copia creada.');
          await refresh();
        });
      } catch { toast('No se pudo crear la copia. Revisa el espacio y los permisos de la carpeta.'); }
      finally { button.disabled = false; }
    };
  }
  if ($('#openDataFolder')) {
    $('#openDataFolder').onclick = async () => {
      try { if (!await api.openFolder()) toast('No se pudo abrir la carpeta.'); }
      catch { toast('No se pudo abrir la carpeta.'); }
    };
  }
  if ($('#restoreBackup')) {
    $('#restoreBackup').onclick = async () => {
      if (!currentName) return;
      const name = currentName;
      $('#restoreBackup').disabled = true;
      if ($('#backupSelect')) $('#backupSelect').disabled = true;
      try {
        await runExclusive(async () => {
          if (!await flush()) return;
          const result = await api.restore(name);
          if (result.data) {
            await acceptData(result.data);
            dialog?.close();
            toast('Copia restaurada.');
            await refresh();
          }
        });
      } catch { toast('No se pudo restaurar la copia. La operación no se ha completado.'); }
      finally {
        if ($('#backupSelect')) $('#backupSelect').disabled = false;
        $('#restoreBackup').disabled = !currentName;
      }
    };
  }
  return { refresh };
}
