const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  openFile: () => ipcRenderer.invoke('open-xlsx'),
  saveHtml: (payload) => ipcRenderer.invoke('save-html', payload),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  showItem: (p) => ipcRenderer.invoke('show-item', p),
  onMenuOpen: (cb) => ipcRenderer.on('menu-open', cb),
  onMenuSave: (cb) => ipcRenderer.on('menu-save', cb),
  onOpenFile: (cb) => ipcRenderer.on('open-file', (event, payload) => cb(payload)),
});
