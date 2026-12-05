import { Menu, Tray } from 'electron';
import { DEFAULT_NOTIFICATION_SETTINGS } from './scheduler.js';

const LEAD_TIMES = [0, 5, 10, 15, 30, 60];

export function createEntrehoraTray({ icon, open, quit, getSettings, updateSettings, loginAvailable }) {
  const tray = new Tray(icon);
  tray.setToolTip('Entrehora');
  tray.on('click', open);

  function refresh() {
    const settings = { autoStart: true, ...DEFAULT_NOTIFICATION_SETTINGS, ...getSettings() };
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Abrir Entrehora', click: open },
      { type: 'separator' },
      {
        label: 'Avisar antes de un bloque',
        submenu: LEAD_TIMES.map((minutes) => ({
          label: minutes === 0 ? 'A la hora exacta' : `${minutes} min antes`,
          type: 'radio',
          checked: settings.appointmentLeadMinutes === minutes,
          click: () => updateSettings({ appointmentLeadMinutes: minutes }),
        })),
      },
      {
        label: 'Resumen del día al encender el PC',
        type: 'checkbox',
        checked: settings.morningSummary,
        click: (item) => updateSettings({ morningSummary: item.checked }),
      },
      {
        label: 'Iniciar con Windows',
        type: 'checkbox',
        visible: loginAvailable,
        checked: settings.autoStart,
        click: (item) => updateSettings({ autoStart: item.checked }),
      },
      { type: 'separator' },
      { label: 'Salir de Entrehora', click: quit },
    ]));
  }

  refresh();
  return {
    refresh,
    destroy: () => tray.destroy(),
  };
}
