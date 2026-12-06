export async function setupHelpSettings(toast) {
  const $ = (selector) => document.querySelector(selector);
  try {
    const info = await window.renglon.system.info();
    $('#appVersion').textContent = `Entrehora ${info.version}`;
    $('#dataLocation').textContent = info.folder;
    $('#setAutoStart').disabled = !info.loginAvailable;
    if (!info.loginAvailable) $('#autoStartDescription').textContent = 'No disponible en este entorno de prueba.';
  } catch {
    $('#appVersion').textContent = 'No se pudo consultar la versión. Vuelve a abrir la aplicación para reintentar.';
  }
  $('#exportDiagnostics').onclick = async () => {
    const button = $('#exportDiagnostics');
    button.disabled = true;
    try { if (await window.renglon.system.diagnostics()) toast('Diagnóstico exportado.'); }
    catch { toast('No se pudo exportar el diagnóstico.'); }
    finally { button.disabled = false; }
  };
}
