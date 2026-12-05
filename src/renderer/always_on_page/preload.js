console.log('[DRAWPEN]: Always-on page preloading...');

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Main -> Renderer
  onUpdateFigures: (callback) => { ipcRenderer.on('update_figures', (_event, figures) => callback(figures)); },
  onRefreshAlwaysOnSettings: (callback) => { ipcRenderer.on('refresh_always_on_settings', (_event, newSettings) => callback(newSettings)); },
});
