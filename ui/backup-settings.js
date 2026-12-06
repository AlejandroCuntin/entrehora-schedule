export function setupBackupSettings({ flush, acceptData, toast, runExclusive }) {
  const $ = (selector) => document.querySelector(selector);
  const api = window.renglon.backup;
  const dialog = $('#backupDialog');
  let previewRequest = 0;
  let listRequest = 0;
  let currentName = null;

  async function refresh() {
    $('#backupStatus').textContent = 'Consultando copias…';
    try {
      const { copies, error, folder } = await api.list();
      $('#backupFolder').textContent = folder;
      $('#backupStatus').textContent = error ? 'La copia automática ha fallado. Crea una copia manual e inténtalo de nuevo.'
        : copies.length ? `Última copia: ${new Date(copies[0].modified).toLocaleString('es')}` : 'Todavía no hay copias. Puedes crear una ahora.';
      return copies;
    } catch {
      $('#backupStatus').textContent = 'No se pudieron consultar las copias. Vuelve a abrir Ajustes para reintentar.';
      return [];
    }
  }

  async function preview() {
    const request = ++previewRequest;
    currentName = null;
    $('#restoreBackup').disabled = true;
    const name = $('#backupSelect').value;
    if (!name) { $('#backupPreview').textContent = 'No hay copias disponibles.'; return; }
    $('#backupPreview').textContent = 'Leyendo copia…';
    try {
      const info = await api.preview(name);
      if (request !== previewRequest) return;
      currentName = name;
      $('#backupPreview').textContent = `${info.things} elementos y ${info.subjects} categorías. Restaurar reemplaza la agenda actual.`;
      $('#restoreBackup').disabled = false;
    } catch {
      if (request === previewRequest) $('#backupPreview').textContent = 'Esta copia está dañada o no es compatible. Elige otra.';
    }
  }

  $('#backupSelect').onchange = preview;
  $('#closeBackups').onclick = () => dialog.close();
  $('#showBackups').onclick = async () => {
    const request = ++listRequest;
    previewRequest++;
    currentName = null;
    $('#backupSelect').replaceChildren();
    $('#backupPreview').textContent = 'Consultando copias…';
    $('#restoreBackup').disabled = true;
    dialog.showModal();
    const copies = await refresh();
    if (request !== listRequest || !dialog.open) return;
    for (const copy of copies) {
      const kind = copy.name.includes('-manual-') ? 'Manual' : copy.name.includes('-antes-de-') ? 'Protección' : 'Automática';
      $('#backupSelect').add(new Option(`${new Date(copy.modified).toLocaleString('es')} · ${kind}`, copy.name));
    }
    await preview();
  };
  dialog.addEventListener('close', () => {
    listRequest++;
    previewRequest++;
    currentName = null;
    $('#restoreBackup').disabled = true;
  });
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
  $('#openDataFolder').onclick = async () => {
    try { if (!await api.openFolder()) toast('No se pudo abrir la carpeta.'); }
    catch { toast('No se pudo abrir la carpeta.'); }
  };
  $('#restoreBackup').onclick = async () => {
    if (!currentName) return;
    const name = currentName;
    $('#restoreBackup').disabled = true;
    $('#backupSelect').disabled = true;
    try {
      await runExclusive(async () => {
        if (!await flush()) return;
        const result = await api.restore(name);
        if (result.data) {
          await acceptData(result.data);
          dialog.close();
          toast('Copia restaurada.');
          await refresh();
        }
      });
    } catch { toast('No se pudo restaurar la copia. La operación no se ha completado.'); }
    finally {
      $('#backupSelect').disabled = false;
      $('#restoreBackup').disabled = !currentName;
    }
  };
  return { refresh };
}
