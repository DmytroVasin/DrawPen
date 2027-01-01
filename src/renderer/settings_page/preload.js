console.log('[DRAWPEN]: Settings page preloading...');

const { contextBridge, ipcRenderer } = require('electron');
const { platform } = process;

contextBridge.exposeInMainWorld('electronAPI', {
  // Renderer -> Main
  getConfiguration: () => ipcRenderer.invoke('get_configuration'),
  openAbout: () => ipcRenderer.invoke('open_about'),
  setShortcut: (key, value) => ipcRenderer.invoke('set_shortcut', key, value),
  canRegisterShortcut: (key, accelerator) => ipcRenderer.invoke('can_register_shortcut', key, accelerator),
  setLaunchOnLogin: (value) => ipcRenderer.invoke('set_launch_on_login', value),
  setAnalyticsEnabled: (value) => ipcRenderer.invoke('set_analytics_enabled', value),
  setStartsHidden: (value) => ipcRenderer.invoke('set_starts_hidden', value),
  setClearDrawingsOnHide: (value) => ipcRenderer.invoke('set_clear_drawings_on_hide', value),
  resetToOriginals: () => ipcRenderer.invoke('reset_to_originals'),
  setShowDrawingBorder: (value) => ipcRenderer.invoke('set_show_drawing_border', value),
  setCuteCursorMode: (value) => ipcRenderer.invoke('set_cute_cursor_mode', value),
  setPenSmoothing: (value) => ipcRenderer.invoke('set_pen_smoothing', value),
  setLaserTimeMs: (value) => ipcRenderer.invoke('set_laser_time', value),
  setAppIconColor: (value) => ipcRenderer.invoke('set_app_icon_color', value),
  setSwapColors: (value) => ipcRenderer.invoke('set_swap_colors', value),
  setToolbarColor: (colorId, value) => ipcRenderer.invoke('set_toolbar_color', colorId, value),
  setToolbarVisibility: (options) => ipcRenderer.invoke('set_toolbar_visibility', options),
  setDrawingMonitor: (value) => ipcRenderer.invoke('set_drawing_monitor', value),
  setDisableToolbarInPointerMode: (value) => ipcRenderer.invoke('set_disable_toolbar_in_pointer_mode', value),
  setToolbarStyle: (value) => ipcRenderer.invoke('set_toolbar_style', value),
  setToolbarOrientation: (value) => ipcRenderer.invoke('set_toolbar_orientation', value),
  setFadeDisappearAfterMs: (value) => ipcRenderer.invoke('set_fade_disappear_after_ms', value),
  setFadeOutDurationTimeMs: (value) => ipcRenderer.invoke('set_fade_out_duration_time_ms', value),
  chooseScreenshotDirectory: () => ipcRenderer.invoke('choose_screenshot_directory'),
  resetScreenshotDirectory: () => ipcRenderer.invoke('reset_screenshot_directory'),
  openScreenshotDirectory: () => ipcRenderer.invoke('open_screenshot_directory'),

  isMac: platform === 'darwin',
});
