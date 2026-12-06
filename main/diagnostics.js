import os from 'node:os';

export function diagnosticReport({ version, data, metrics, backupError }) {
  return {
    generatedAt: new Date().toISOString(),
    app: { name: 'Entrehora', version },
    runtime: { electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node },
    system: { platform: process.platform, architecture: process.arch, release: os.release(), memoryBytes: os.totalmem() },
    agenda: { items: data.things.length, categories: data.subjects.length, schemaVersion: data.version },
    backup: { error: Boolean(backupError) },
    processes: metrics.map(({ type, cpu, memory }) => ({ type, cpu, memory })),
  };
}
