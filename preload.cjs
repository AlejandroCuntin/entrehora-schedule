const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('renglon', {
  load: () => ipcRenderer.invoke('data:load'),
  system: {
    info: () => ipcRenderer.invoke('system:info'),
    diagnostics: () => ipcRenderer.invoke('system:diagnostics'),
  },
  save: (data) => ipcRenderer.invoke('data:save', data),
  onPrepareClose: (callback) => ipcRenderer.on('data:prepareClose', async (_event, token) => {
    let ok = false;
    try { ok = await callback(); } catch {}
    ipcRenderer.send('data:closeReady', token, ok);
  }),
  onCloseCanceled: (callback) => ipcRenderer.on('data:closeCanceled', callback),
  backup: {
    openFolder: () => ipcRenderer.invoke('data:openFolder'),
    exportFile: () => ipcRenderer.invoke('data:export'),
    importFile: () => ipcRenderer.invoke('data:import'),
    list: () => ipcRenderer.invoke('backup:list'),
    create: (reason) => ipcRenderer.invoke('backup:create', reason),
    preview: (name) => ipcRenderer.invoke('backup:preview', name),
    restore: (name) => ipcRenderer.invoke('backup:restore', name),
  },
  settings: {
    reset: () => ipcRenderer.invoke('settings:reset'),
    getNotification: () => ipcRenderer.invoke('settings:getNotification'),
    updateNotification: (changes) => ipcRenderer.invoke('settings:updateNotification', changes),
  },
  win: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
    close: () => ipcRenderer.invoke('window:close'),
    isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
    startFullscreenDrag: () => ipcRenderer.invoke('window:startFullscreenDrag'),
    moveFullscreenDrag: () => ipcRenderer.send('window:moveFullscreenDrag'),
    endFullscreenDrag: () => ipcRenderer.send('window:endFullscreenDrag'),
    onFullscreenChange: (callback) => ipcRenderer.on('window:fullscreen', (_event, fs) => callback(fs)),
    onReset: (callback) => ipcRenderer.on('window:reset', () => callback()),
  },
  notifications: {
    onOpen: (callback) => ipcRenderer.on('notifications:open', (_event, target) => callback(target)),
    onOpening: (callback) => ipcRenderer.on('notifications:opening', () => callback()),
    ready: () => ipcRenderer.send('notifications:ready'),
    test: () => ipcRenderer.invoke('notifications:test'),
  },
});
