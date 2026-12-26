export const DEFAULT_SHORTCUTS = Object.freeze({
  undo: true,
  search: true,
  newBlock: true,
  fullscreen: true,
  navigateDates: true,
  noteMarkdown: true,
});

export const DEFAULT_SETTINGS = Object.freeze({
  name: '', theme: 'dark', palette: 'amber', normalColor: null, fontPx: 17,
  dayStart: 480, dayEnd: 1440, defaultMinutes: 60, defaultView: 'week',
  openingReminder: true, openingFrequency: 'always', openingMaxPerDay: 5, openingWindowStart: 480, openingWindowEnd: 720,
  openingSound: true, fullscreenOnStart: true,
  closeAction: 'tray', rememberWindow: true, snapMinutes: 15,
  upcomingDays: 20,
  mobileCreateMode: 'both',
  visibleDays: [1, 2, 3, 4, 5, 6, 0],
  shortcuts: DEFAULT_SHORTCUTS,
});

export const DEFAULT_NOTIFICATIONS = Object.freeze({
  autoStart: false, appointmentLeadMinutes: 15, morningSummary: false,
  summaryMinutes: 540, sound: true, quietEnabled: false,
  quietStart: 1320, quietEnd: 480,
});

const record = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const integer = (value, min, max, fallback) => Number.isInteger(value) && value >= min && value <= max ? value : fallback;
const choice = (value, choices, fallback) => choices.includes(value) ? value : fallback;

export function normalizeSettings(value) {
  const source = record(value);
  const s = { ...source, ...DEFAULT_SETTINGS };
  for (const key of ['openingReminder', 'openingSound', 'fullscreenOnStart', 'rememberWindow']) {
    s[key] = typeof source[key] === 'boolean' ? source[key] : DEFAULT_SETTINGS[key];
  }
  const rawFreq = source.openingFrequency ?? (source.openingReminder === false ? 'never' : 'always');
  s.openingFrequency = choice(rawFreq, ['always', 'once', 'times', 'hours', 'never'], 'always');
  s.openingReminder = s.openingFrequency !== 'never';
  s.openingMaxPerDay = integer(source.openingMaxPerDay, 1, 20, DEFAULT_SETTINGS.openingMaxPerDay);
  s.openingWindowStart = integer(source.openingWindowStart, 0, 1439, DEFAULT_SETTINGS.openingWindowStart);
  s.openingWindowEnd = integer(source.openingWindowEnd, 0, 1439, DEFAULT_SETTINGS.openingWindowEnd);
  s.name = typeof source.name === 'string' ? source.name.trim().slice(0, 40) : '';
  s.theme = choice(source.theme, ['dark', 'light', 'system'], 'dark');
  s.palette = choice(source.palette, ['amber', 'blue'], 'amber');
  s.normalColor = typeof source.normalColor === 'string' && /^#[0-9a-f]{6}$/i.test(source.normalColor)
    ? source.normalColor.toLowerCase() : null;
  s.defaultView = choice(source.defaultView, ['day', 'week', 'month'], 'week');
  s.closeAction = choice(source.closeAction, ['tray', 'quit'], 'tray');
  s.fontPx = integer(source.fontPx ?? ({ normal: 17, large: 19, xlarge: 21 }[source.fontScale]), 15, 22, 17);
  s.dayStart = integer(source.dayStart, 0, 1319, 480);
  s.dayEnd = integer(source.dayEnd, s.dayStart + 61, 1440, 1440);
  s.defaultMinutes = choice(source.defaultMinutes, [30, 45, 60, 90, 120], 60);
  s.snapMinutes = choice(source.snapMinutes, [5, 10, 15, 30], 15);
  s.upcomingDays = integer(source.upcomingDays, 1, 365, 20);
  s.mobileCreateMode = choice(source.mobileCreateMode, ['button', 'touch', 'both'], 'both');
  const days = Array.isArray(source.visibleDays) ? source.visibleDays : [];
  s.visibleDays = [1, 2, 3, 4, 5, 6, 0].filter((day) => days.includes(day));
  if (!s.visibleDays.length) s.visibleDays = [...DEFAULT_SETTINGS.visibleDays];
  const rawShortcuts = record(source.shortcuts);
  s.shortcuts = Object.fromEntries(
    Object.keys(DEFAULT_SHORTCUTS).map((key) => [
      key,
      typeof rawShortcuts[key] === 'boolean' ? rawShortcuts[key] : DEFAULT_SHORTCUTS[key],
    ]),
  );
  delete s.fontScale;
  delete s.welcomeCompleted;
  return s;
}

export function normalizeNotifications(value) {
  const source = record(value);
  const s = { ...DEFAULT_NOTIFICATIONS };
  for (const key of ['autoStart', 'morningSummary', 'sound', 'quietEnabled']) {
    if (typeof source[key] === 'boolean') s[key] = source[key];
  }
  s.appointmentLeadMinutes = integer(source.appointmentLeadMinutes, -1, 1440, 15);
  for (const key of ['summaryMinutes', 'quietStart', 'quietEnd']) {
    s[key] = integer(source[key], 0, 1439, s[key]);
  }
  if (s.quietStart === s.quietEnd) s.quietEnabled = false;
  return s;
}

export function isQuietTime(settings, date = new Date()) {
  const s = normalizeNotifications(settings);
  if (!s.quietEnabled) return false;
  const minutes = date.getHours() * 60 + date.getMinutes();
  return s.quietStart < s.quietEnd
    ? minutes >= s.quietStart && minutes < s.quietEnd
    : minutes >= s.quietStart || minutes < s.quietEnd;
}

export function shouldShowOpeningReminder(settings, now = new Date(), shownState = null) {
  const s = normalizeSettings(settings);
  if (s.openingFrequency === 'never' || s.openingReminder === false) return false;
  if (s.openingFrequency === 'always') return true;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const shownDay = typeof shownState === 'string' ? shownState : (shownState?.day || null);
  const shownCount = typeof shownState === 'string'
    ? (shownDay === today ? 1 : 0)
    : (shownDay === today ? Math.max(0, Number(shownState?.count) || 0) : 0);
  if (s.openingFrequency === 'once') {
    return shownCount < 1;
  }
  if (s.openingFrequency === 'times') {
    return shownCount < s.openingMaxPerDay;
  }
  if (s.openingFrequency === 'hours') {
    const minutes = now.getHours() * 60 + now.getMinutes();
    if (s.openingWindowStart === s.openingWindowEnd) return true;
    return s.openingWindowStart < s.openingWindowEnd
      ? minutes >= s.openingWindowStart && minutes < s.openingWindowEnd
      : minutes >= s.openingWindowStart || minutes < s.openingWindowEnd;
  }
  return true;
}
