import { normalizeSettings, normalizeNotifications } from '../ui/settings.js';

export function seed() {
  return {
    version: 1,
    settings: normalizeSettings(),
    notificationSettings: normalizeNotifications(),
    subjects: [],
    things: [],
    habits: [],
    habitLog: {},
    goals: {},
    sessions: [],
    titleMemory: {},
  };
}
