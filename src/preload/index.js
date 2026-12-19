const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('activityAPI', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  savePreset: (preset) => ipcRenderer.invoke('preset:save', preset),
  duplicatePreset: (id) => ipcRenderer.invoke('preset:duplicate', id),
  toggleFavorite: (id) => ipcRenderer.invoke('preset:toggle-favorite', id),
  deletePreset: (id) => ipcRenderer.invoke('preset:delete', id),
  exportSinglePreset: (id) => ipcRenderer.invoke('preset:export-one', id),
  importSinglePreset: () => ipcRenderer.invoke('preset:import-one'),
  exportPresets: () => ipcRenderer.invoke('presets:export'),
  importPresets: () => ipcRenderer.invoke('presets:import'),
  connectRpc: (preset) => ipcRenderer.invoke('rpc:connect', preset),
  disconnectRpc: () => ipcRenderer.invoke('rpc:disconnect'),
  clearHistory: () => ipcRenderer.invoke('history:clear'),
  configureRandomMode: (cfg) => ipcRenderer.invoke('random:configure', cfg),
  openExternal: (url) => ipcRenderer.invoke('external:open', url),
  cleanupUninstall: () => ipcRenderer.invoke('cleanup:wipe-and-uninstall'),
  onStatus: (callback) => ipcRenderer.on('rpc:status', (_event, status) => callback(status)),
  onConfigUpdated: (callback) => ipcRenderer.on('config:updated', (_event, data) => callback(data))
});
