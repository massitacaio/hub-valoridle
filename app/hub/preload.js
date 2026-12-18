const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hub', {
  onShortcut: cb => ipcRenderer.on('shortcut', (_e, cmd) => cb(cmd)),
  onGuestFocus: cb => ipcRenderer.on('guest-focus', (_e, id) => cb(id)),
  setEconomy: (id, on) => ipcRenderer.invoke('set-economy', id, on),
  version: () => ipcRenderer.invoke('hub-version'),
  updateStatus: () => ipcRenderer.invoke('update-status'),
  onUpdateReady: cb => ipcRenderer.on('update-ready', (_e, v) => cb(v)),
  restart: () => ipcRenderer.invoke('restart-app')
});
