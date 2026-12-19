const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('activityAPI', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  savePreset: (preset) => ipcRenderer.invoke('preset:save', preset),
  deletePreset: (id) => ipcRenderer.invoke('preset:delete', id),
  connectRpc: (preset) => ipcRenderer.invoke('rpc:connect', preset),
  disconnectRpc: () => ipcRenderer.invoke('rpc:disconnect'),
  exportPresets: () => ipcRenderer.invoke('presets:export'),
  importPresets: () => ipcRenderer.invoke('presets:import'),
  openExternal: (url) => ipcRenderer.invoke('external:open', url),
  cleanupUninstall: () => ipcRenderer.invoke('cleanup:wipe-and-uninstall'),
  onStatus: (callback) => ipcRenderer.on('rpc:status', (_event, status) => callback(status)),
  onConfigUpdated: (callback) => ipcRenderer.on('config:updated', (_event, data) => callback(data))
});
