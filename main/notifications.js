import { Notification } from 'electron';
import { hhmm } from '../ui/dates.js';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function soundProfile(notification) {
  const isExam = notification.kind === 'examen'
    || (notification.type === 'missed' && (notification.alerts ?? []).some((a) => a.kind === 'examen'));
  if (isExam) {
    return { scenario: 'reminder', sound: 'ms-winsoundevent:Notification.Reminder' };
  }
  const isPriority = notification.kind === 'entrega'
    || notification.type === 'missed'
    || notification.type === 'reminder';
  if (isPriority) {
    return { scenario: 'reminder', sound: 'ms-winsoundevent:Notification.Mail' };
  }
  return { scenario: 'default', sound: 'ms-winsoundevent:Notification.IM' };
}

function buildWindowsToastXml({ title, body, icon, silent, scenario = 'default', sound = 'ms-winsoundevent:Notification.Default' }) {
  const image = icon
    ? `<image placement="appLogoOverride" src="${escapeXml(icon)}" />`
    : '';
  return `<toast scenario="${escapeXml(scenario)}">`
    + `<visual><binding template="ToastGeneric">`
    + image
    + `<text>${escapeXml(title)}</text>`
    + `<text>${escapeXml(body)}</text>`
    + `</binding></visual>`
    + (silent ? '<audio silent="true" />' : `<audio src="${escapeXml(sound)}" loop="false" />`)
    + `</toast>`;
}

function description(notification) {
  if (notification.type === 'test') {
    return {
      title: 'Entrehora · prueba de aviso',
      body: 'Así sonarán tus recordatorios. Haz clic aquí para abrir Entrehora.',
      target: { day: notification.day },
    };
  }
  if (notification.type === 'missed') {
    const { alerts } = notification;
    const latest = alerts.slice(-3).reverse();
    const lines = latest.map((alert) => alert.text);
    if (alerts.length > latest.length) lines.push(`${alerts.length - latest.length} más`);
    return {
      title: alerts.length === 1 ? 'Un aviso pendiente' : `${alerts.length} avisos pendientes`,
      body: lines.join('\n'),
      target: { id: latest[0].id, day: latest[0].day },
    };
  }
  if (notification.type === 'summary') {
    const { things, day } = notification;
    const labels = things.slice(0, 3).map((thing) => {
      const time = typeof thing.start === 'number' ? hhmm(thing.start) : thing.start;
      return time ? `${time} · ${thing.text}` : thing.text;
    });
    if (things.length > labels.length) labels.push(`${things.length - labels.length} más`);
    return {
      title: 'Tu horario de hoy',
      body: labels.join('\n') || 'No tienes nada apuntado en el horario de hoy.',
      target: { day },
    };
  }
  const { id, day, text, start, kind } = notification;
  const title = notification.type === 'appointment'
    ? (kind === 'examen' ? `Examen a las ${hhmm(start)}` : kind === 'entrega' ? `Prioritario · ${hhmm(start)}` : `Próximo bloque · ${hhmm(start)}`)
    : 'Recordatorio de Entrehora';
  return {
    title,
    body: text,
    target: { id, day },
  };
}

export function createNotifier({ icon, open, getSettings = () => ({}) }) {
  const active = new Set();
  return function notify(notification) {
    if (!Notification.isSupported()) return false;
    const { title, body, target } = description(notification);
    const { scenario, sound } = soundProfile(notification);
    const silent = getSettings().sound === false;
    const toast = new Notification(
      process.platform === 'win32'
        ? { toastXml: buildWindowsToastXml({ title, body, icon, scenario, sound, silent }) }
        : { title, body, icon, silent },
    );
    active.add(toast);
    // Windows puede emitir «close» al ocultar el banner antes de un clic en el centro de notificaciones.
    const expiry = setTimeout(release, 7 * 24 * 60 * 60 * 1000);
    expiry.unref();
    function release() {
      clearTimeout(expiry);
      active.delete(toast);
      toast.removeAllListeners('click');
      toast.removeAllListeners('close');
      toast.removeAllListeners('show');
      toast.removeAllListeners('failed');
    }
    toast.once('click', () => {
      release();
      open(target);
    });
    if (process.platform !== 'win32') toast.once('close', release);
    return new Promise((resolve) => {
      const deadline = setTimeout(() => {
        release();
        resolve(false);
      }, 5000);
      const settle = (result) => {
        clearTimeout(deadline);
        resolve(result);
      };
      toast.once('show', () => settle(true));
      toast.once('failed', (_event, error) => {
        release();
        console.error('Windows no pudo mostrar un aviso de Entrehora:', error);
        settle(false);
      });
      try {
        toast.show();
      } catch {
        release();
        settle(false);
      }
    });
  };
}
