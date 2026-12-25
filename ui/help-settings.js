export async function setupHelpSettings(toast) {
  const $ = (selector) => document.querySelector(selector);
  try {
    const info = await window.renglon.system.info();
    if ($('#appVersion')) $('#appVersion').textContent = `Kora ${info.version}`;
    if ($('#dataLocation')) $('#dataLocation').textContent = info.folder;
    if ($('#setAutoStart')) $('#setAutoStart').disabled = !info.loginAvailable;
    if (!info.loginAvailable && $('#autoStartDescription')) {
      $('#autoStartDescription').textContent = 'No disponible en este entorno de prueba.';
    }
  } catch {
    if ($('#appVersion')) $('#appVersion').textContent = 'Kora 1.0.0';
  }
  const exportBtn = $('#exportDiagnostics');
  if (exportBtn) {
    exportBtn.onclick = async () => {
      exportBtn.disabled = true;
      try { if (await window.renglon.system.diagnostics()) toast('Diagnóstico exportado.'); }
      catch { toast('No se pudo exportar el diagnóstico.'); }
      finally { exportBtn.disabled = false; }
    };
  }
}
