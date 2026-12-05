export function seed() {
  return {
    version: 1,
    settings: { name: '', dayStart: 480, dayEnd: 1440 },
    notificationSettings: { autoStart: false },
    subjects: [],
    things: [],
    habits: [],
    habitLog: {},
    goals: {},
    sessions: [],
    titleMemory: {},
  };
}
