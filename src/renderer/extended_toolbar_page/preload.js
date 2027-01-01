console.log('[DRAWPEN]: Extended toolbar page preloading...');

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Renderer -> Main
  invokeGetSettings: () => ipcRenderer.invoke('get_settings'),
  invokeCloseApp:    () => ipcRenderer.invoke('close_app'),
  invokeDrawMode:    () => ipcRenderer.invoke('toggle_draw_or_pointer_window'),
});
