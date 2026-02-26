const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('eagerEyes', {
  getInterval: () => ipcRenderer.invoke('get-interval'),
  setInterval: (val) => ipcRenderer.invoke('set-interval', val),
  getTimerStatus: () => ipcRenderer.invoke('get-timer-status'),
  toggleTimer: () => ipcRenderer.invoke('toggle-timer'),
  getRemainingSeconds: () => ipcRenderer.invoke('get-remaining-seconds'),
});
