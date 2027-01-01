import { app, Tray, Menu, BrowserWindow, screen, globalShortcut, shell, ipcMain, nativeTheme, systemPreferences, desktopCapturer, dialog, clipboard, ClipboardItem } from 'electron';
import Store from 'electron-store';
import { randomUUID } from 'crypto';
import { isDeepStrictEqual } from 'util';
import { PostHog } from 'posthog-node'
import fs from 'fs';
import path from 'path';
import os from 'os';
import electronSquirrelStartup from 'electron-squirrel-startup';

if (electronSquirrelStartup) {
  app.quit();
}

const isDevelopment = process.env.NODE_ENV === 'development'
const isDebugLoggingEnabled = process.env.DRAWPEN_DEBUG === '1'
const isLoggingEnabled = isDevelopment || isDebugLoggingEnabled

const isMac = process.platform === 'darwin'
const isMas = process.mas === true
const isLinux = process.platform === 'linux'
const isWin = process.platform === 'win32'

const KEY_SHOW_HIDE_APP        = 'CmdOrCtrl+Shift+A'
const KEY_SHOW_HIDE_TOOLBAR    = 'CmdOrCtrl+T'
const KEY_SHOW_HIDE_WHITEBOARD = 'CmdOrCtrl+E'
const KEY_CLEAR_DESK           = 'CmdOrCtrl+K'
const KEY_SETTINGS             = 'CmdOrCtrl+,'
const KEY_MAKE_SCREENSHOT      = 'CmdOrCtrl+Shift+P'
const KEY_START_ZOOM           = 'CmdOrCtrl+Shift+M'
const KEY_Q                    = 'CmdOrCtrl+Q'
const KEY_NULL                 = '[NULL]'

const EXTENDED_TOOLBAR_WINDOW_MARGIN = 10
const EXTENDED_TOOLBAR_SIZES = {
  classic: {
    horizontal: { width: 80, height: 72 },
    vertical: { width: 80, height: 72 },
  },
  compact: {
    horizontal: { width: 63, height: 44 },
    vertical: { width: 44, height: 63 },
  },
}

let lastShortcutTime = 0;
const throttleDelay = 250;
const updateStoreDelay = 300;

const schema = {
  user_id: {
    type: 'string',
    default: randomUUID()
  },
  show_whiteboard: {
    type: 'boolean',
    default: false
  },
  whiteboard_color: {
    type: 'string',
    default: 'white'
  },
  whiteboard_layout: {
    type: 'object',
    default: {
      x: 10,
      y: 10,
      width: 80,
      height: 80,
    }
  },
  whiteboard_opacity: {
    type: 'number',
    default: 100
  },
  whiteboard_style: {
    type: 'string',
    default: 'dots'
  },
  whiteboard_spacing: {
    type: 'number',
    default: 40
  },
  show_tool_bar: {
    type: 'boolean',
    default: true
  },
  disable_toolbar_in_pointer_mode: {
    type: 'boolean',
    default: false
  },
  always_on_mode: {
    type: 'boolean',
    default: false
  },
  tool_bar_style: {
    type: 'string',
    enum: ['classic', 'compact'],
    default: 'classic'
  },
  tool_bar_orientation: {
    type: 'string',
    enum: ['horizontal', 'vertical'],
    default: 'horizontal'
  },
  tool_bar_reversed: {
    type: 'boolean',
    default: false
  },
  tool_bar_x: {
    type: 'number',
    default: 10
  },
  tool_bar_y: {
    type: 'number',
    default: 10
  },
  tool_bar_active_tool: {
    type: 'string',
    default: 'brush'
  },
  tool_bar_active_color_index: {
    type: 'number',
    default: 1
  },
  tool_bar_color_palette: {
    type: 'object',
    default: {
      color_1: '#529BE0',
      color_2: '#E05252',
      color_3: '#52E06C',
      color_4: '#E0A552',
      color_5: '#FFFFFF',
      color_6: '#1E1E1E',
    }
  },
  tool_bar_active_weight_index: {
    type: 'number',
    default: 2
  },
  tool_bar_default_brush: {
    type: 'string',
    default: 'brush'
  },
  tool_bar_default_figure: {
    type: 'string',
    default: 'arrow'
  },
  tool_bar_collapsed: {
    type: 'boolean',
    default: false
  },
  tool_bar_show_brush: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_pen: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_fadepen: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_arrow: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_flat_arrow: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_rectangle: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_diamond: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_oval: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_line: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_stamp: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_text: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_highlighter: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_laser: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_eraser: {
    type: 'boolean',
    default: true
  },
  tool_bar_show_clear_desk: {
    type: 'boolean',
    default: false
  },
  active_monitor_id: { // show on what monitor we renderED draw window last time
    type: 'number',
  },
  show_drawing_border: {
    type: 'boolean',
    default: true
  },
  cute_cursor_mode: {
    type: 'string',
    enum: ['permanent', 'fade', 'dot', 'hidden'],
    default: 'permanent'
  },
  pen_smoothing: {
    type: 'boolean',
    default: true
  },
  app_icon_color: {
    type: 'string',
    default: 'default'
  },
  launch_on_login: {
    type: 'boolean',
    default: false
  },
  analytics_enabled: {
    type: 'boolean',
    default: !isMas
  },
  key_binding_show_hide_app: {
    type: 'string',
    default: KEY_SHOW_HIDE_APP
  },
  key_binding_show_hide_toolbar: {
    type: 'string',
    default: KEY_SHOW_HIDE_TOOLBAR
  },
  key_binding_show_hide_whiteboard: {
    type: 'string',
    default: KEY_SHOW_HIDE_WHITEBOARD
  },
  key_binding_clear_desk: {
    type: 'string',
    default: KEY_CLEAR_DESK
  },
  fade_disappear_after_ms: {
    type: 'number',
    default: 1500
  },
  fade_out_duration_time_ms: {
    type: 'number',
    default: 1000
  },
  laser_time: {
    type: 'number',
    default: 2000
  },
  swap_colors_indexes: {
    type: 'array',
    default: [1, 2]
  },
  starts_hidden: {
    type: 'boolean',
    default: false
  },
  clear_drawings_on_hide: {
    type: 'boolean',
    default: false
  },
  drawing_monitor: {
    type: 'object',
    default: {
      mode: 'auto', // auto | fixed
      display_id: null,
      label: null,
    }
  },
  screenshot_directory: {
    type: 'string',
    default: path.join(app.getPath('pictures'), 'drawpen'),
  },
  screenshot_directory_bookmark: {
    type: 'string',
    default: '',
  },
};

// rawLog('[STORE PATH]:', app.getPath('userData') + '/config.json');
const store = new Store({
  schema
});

store.onDidChange('show_tool_bar', (newValue, oldValue) => {
  updateExternalToolbarVisibility()
  updateContextMenu()
})
store.onDidChange('show_whiteboard', (newValue, oldValue) => {
  updateContextMenu()
})
store.onDidChange('always_on_mode', (newValue, oldValue) => {
  if (!newValue) {
    hideWindow(alwaysOnWindow)
  }

  updateContextMenu()
})

if (isLoggingEnabled) {
  rawLog('Initial store: ', store.store)

  store.onDidAnyChange((newStore, oldStore) => {
    const storeDiff = Object.fromEntries(
      Object.entries(newStore).filter(([key, value]) => !isDeepStrictEqual(value, oldStore[key]))
    )

    rawLog('Updated store: ', storeDiff)
  })
}

let tray
let mainWindow
let extendedToolbarWindow
let alwaysOnWindow
let aboutWindow
let settingsWindow
let releaseScreenshotDirectoryAccessFn

let isQuitting = false
let startAsHidden = false
let drawingMode = false
let zoomMode = false
let zoomModeStarting = false

let extendedToolbarPositionStoreTimeout = null

const iconSrc = {
  WHITE:           path.resolve(__dirname, '../renderer/assets/trayIconWhite.png'),
  BLACK:           path.resolve(__dirname, '../renderer/assets/trayIconBlack.png'),
  DARWIN_TEMPLATE: path.resolve(__dirname, '../renderer/assets/trayIconTemplate@2x.png'),
}

function getTrayIconPath() {
  if (isMac) return iconSrc.DARWIN_TEMPLATE

  const appIconColor = store.get('app_icon_color')

  if (appIconColor === 'white') return iconSrc.WHITE
  if (appIconColor === 'black') return iconSrc.BLACK

  if (isWin && nativeTheme.shouldUseDarkColors) return iconSrc.WHITE
  if (isWin) return iconSrc.BLACK

  if (isLinux) return iconSrc.WHITE

  return iconSrc.BLACK
}

function updateContextMenu() {
  rawLog('Updating context menu...')

  if (!tray) return;

  const show_tool_bar   = store.get('show_tool_bar')
  const show_whiteboard = store.get('show_whiteboard')
  const always_on_mode  = store.get('always_on_mode')

  const key_show_hide_app        = store.get('key_binding_show_hide_app')
  const key_show_hide_toolbar    = store.get('key_binding_show_hide_toolbar')
  const key_show_hide_whiteboard = store.get('key_binding_show_hide_whiteboard')
  const key_clear_desk           = store.get('key_binding_clear_desk')

  const accelForTray = (accel) => {
    if (!accel) return undefined;
    if (accel === KEY_NULL) return undefined;

    if (isLinux) return undefined; // Disable tray menu accelerators on Linux

    return accel
  };

  const withAccelHint = (label, accel) => {
    if (!accel) return label;
    if (accel === KEY_NULL) return label;

    if (isLinux) {
      return `${label} (${normalizeAcceleratorForUI(accel)})`;
    }

    return label;
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: withAccelHint((drawingMode ? 'Enable Pointer Mode' : 'Enable Draw Mode'), key_show_hide_app),
      accelerator: accelForTray(key_show_hide_app),
      click: toggleDrawOrPointerMode
    },
    {
      label: withAccelHint((show_tool_bar ? 'Hide Toolbar' : 'Show Toolbar'), key_show_hide_toolbar),
      accelerator: accelForTray(key_show_hide_toolbar),
      click: toggleToolbar
    },
    {
      label: withAccelHint((show_whiteboard ? 'Hide Whiteboard' : 'Show Whiteboard'), key_show_hide_whiteboard),
      accelerator: accelForTray(key_show_hide_whiteboard),
      click: toggleWhiteboard
    },
    {
      label: withAccelHint('Clear desk', key_clear_desk),
      accelerator: accelForTray(key_clear_desk),
      click: resetScreen
    },
    { type: 'separator' },
    {
      type: 'checkbox',
      label: 'Always-On Mode',
      checked: always_on_mode,
      click: toggleAlwaysOnMode
    },
    { type: 'separator' },
    {
      label: 'Reset to original',
      click: resetApp
    },
    {
      label: withAccelHint('Settings', KEY_SETTINGS),
      accelerator: accelForTray(KEY_SETTINGS),
      click: showSettingsWindow
    },
    { type: 'separator' },
    {
      label: withAccelHint('Capture Screen (Beta)', KEY_MAKE_SCREENSHOT),
      accelerator: accelForTray(KEY_MAKE_SCREENSHOT),
      click: makeScreenshot
    },
    {
      label: withAccelHint(zoomMode ? 'Exit Zoom' : 'Zoom Screen (Beta)', KEY_START_ZOOM),
      accelerator: accelForTray(KEY_START_ZOOM),
      click: toggleZoomMode
    },
    { type: 'separator' },
    {
      label: 'About DrawPen',
      click: showAboutWindow
    },
    {
      label: withAccelHint('Quit', KEY_Q),
      accelerator: accelForTray(KEY_Q),
      click: quitApp
    }
  ]);

  tray.setContextMenu(contextMenu);
}

function registerTrayActions() {
  nativeTheme.on('updated', () => {
    if (!tray) return;

    tray.setImage(getTrayIconPath())
  })

  if (isWin || isLinux) {
    tray.on('click', () => {
      toggleDrawOrPointerMode()
    })
  }
}

function createMainWindow() {
  const currentDisplay = getLockedMonitor() || getActiveMonitor() || getUnderCursorMonitor()

  if (store.get('active_monitor_id') !== currentDisplay.id) {
    store.set('active_monitor_id', currentDisplay.id)
  }

  let { x: displayX, y: displayY, width: displayWidth, height: displayHeight } = currentDisplay.workArea

  let isResizable = false
  let hasDevTools = false

  if (isDevelopment) {
    displayWidth = 500
    displayHeight = 500
    isResizable = true
    hasDevTools = true
  }

  mainWindow = new BrowserWindow({
    show: false,
    x: displayX,
    y: displayY,
    width: displayWidth,
    height: displayHeight,
    transparent: true,
    backgroundColor: '#00000000', // 8-symbol ARGB
    resizable: isResizable,
    minimizable: false,
    maximizable: false,
    frame: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    opacity: 0.9999999, // Fix transparency rendering artifacts
    autoHideMenuBar: true,
    webPreferences: {
      devTools: hasDevTools,
      nodeIntegration: false,
      preload: APP_WINDOW_PRELOAD_WEBPACK_ENTRY,
    }
  })

  mainWindow.loadURL(APP_WINDOW_WEBPACK_ENTRY);
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  mainWindow.on('close', function (event) {
    rawLog('Main window: on close')

    if (isQuitting) return;

    event.preventDefault();

    hideApp()
  })

  mainWindow.on('closed', function () {
    mainWindow = null

    app.quit()
  })

  mainWindow.webContents.setVisualZoomLevelLimits(1, 1);
  mainWindow.webContents.on('before-input-event', preventBrowserZoom);
  mainWindow.webContents.on('did-start-loading', () => {
    zoomModeStarting = false
    zoomMode = false

    updateContextMenu()
  })

  rawLog('Main Window:', currentDisplay.workArea)
}

function getExtendedToolbarWindowSize() {
  const toolbarStyle = store.get('tool_bar_style')
  const orientation = store.get('tool_bar_orientation')
  const { width, height } = EXTENDED_TOOLBAR_SIZES[toolbarStyle][orientation]

  return {
    width: width + EXTENDED_TOOLBAR_WINDOW_MARGIN * 2,
    height: height + EXTENDED_TOOLBAR_WINDOW_MARGIN * 2,
  }
}

function createExtendedToolbarWindow() {
  let hasDevTools = false

  if (isDevelopment) {
    hasDevTools = true
  }

  extendedToolbarWindow = new BrowserWindow({
    show: false,
    ...getExtendedToolbarWindowSize(),
    transparent: true,
    backgroundColor: '#00000000', // 8-symbol ARGB
    resizable: false,
    minimizable: false,
    maximizable: false,
    frame: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    opacity: 0.9999999, // Fix transparency rendering artifacts
    autoHideMenuBar: true,
    webPreferences: {
      devTools: hasDevTools,
      nodeIntegration: false,
      preload: EXTENDED_TOOLBAR_WINDOW_PRELOAD_WEBPACK_ENTRY,
    }
  })

  extendedToolbarWindow.loadURL(EXTENDED_TOOLBAR_WINDOW_WEBPACK_ENTRY)
  extendedToolbarWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  extendedToolbarWindow.on('close', function (event) {
    rawLog('Extended toolbar window: on close')

    if (isQuitting) return;

    event.preventDefault();

    hideApp()
  })

  extendedToolbarWindow.on('closed', () => {
    if (extendedToolbarPositionStoreTimeout) {
      clearTimeout(extendedToolbarPositionStoreTimeout)
      extendedToolbarPositionStoreTimeout = null
    }

    extendedToolbarWindow = null

    app.quit()
  })

  extendedToolbarWindow.on('move', () => {
    scheduleStoreToolbarPositionFromExtendedWindow()
  })

  extendedToolbarWindow.webContents.once('did-finish-load', () => {
    if (startAsHidden) return;

    enablePointerMode()
  })

  extendedToolbarWindow.webContents.setVisualZoomLevelLimits(1, 1);
  extendedToolbarWindow.webContents.on('before-input-event', preventBrowserZoom);
}

function createAlwaysOnWindow() {
  let { x: displayX, y: displayY, width: displayWidth, height: displayHeight } = mainWindow.getBounds()

  let hasDevTools = false

  if (isDevelopment) {
    hasDevTools = true
  }

  alwaysOnWindow = new BrowserWindow({
    show: false,
    x: displayX,
    y: displayY,
    width: displayWidth,
    height: displayHeight,
    transparent: true,
    backgroundColor: '#00000000', // 8-symbol ARGB
    resizable: false,
    minimizable: false,
    maximizable: false,
    frame: false,
    hasShadow: false,
    alwaysOnTop: true,
    focusable: false,
    skipTaskbar: true,
    opacity: 0.9999999, // Fix transparency rendering artifacts
    autoHideMenuBar: true,
    webPreferences: {
      devTools: hasDevTools,
      nodeIntegration: false,
      preload: ALWAYS_ON_WINDOW_PRELOAD_WEBPACK_ENTRY,
    }
  })

  alwaysOnWindow.loadURL(ALWAYS_ON_WINDOW_WEBPACK_ENTRY)
  alwaysOnWindow.setIgnoreMouseEvents(true)
  alwaysOnWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  alwaysOnWindow.on('closed', () => {
    alwaysOnWindow = null
  })

  alwaysOnWindow.webContents.on('did-finish-load', () => {
    refreshAlwaysOnSettingsInRenderer()
  })
}

function showAboutWindow() {
  if (zoomModeStarting) return

  withThrottle(() => {
    if (aboutWindow) {
      aboutWindow.focus();
    } else {
      createAboutWindow();
    }

    if (drawingMode) {
      enablePointerMode()
    }
  });
}

function createAboutWindow() {
  let hasDevTools = false

  if (isDevelopment) {
    hasDevTools = true
  }

  aboutWindow = new BrowserWindow({
    show: false,
    width: 250,
    height: 230,
    useContentSize: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    autoHideMenuBar: true,
    webPreferences: {
      devTools: hasDevTools,
      nodeIntegration: false,
      preload: ABOUT_WINDOW_PRELOAD_WEBPACK_ENTRY,
    }
  })
  aboutWindow.center();

  aboutWindow.loadURL(ABOUT_WINDOW_WEBPACK_ENTRY)

  aboutWindow.on('minimize', (event) => {
    event.preventDefault()
  })

  aboutWindow.on('closed', () => {
    aboutWindow = null
  })

  aboutWindow.webContents.on('did-finish-load', () => {
    aboutWindow.show()
  })

  aboutWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);

    return { action: "deny" };
  })

  aboutWindow.webContents.setVisualZoomLevelLimits(1, 1);
  aboutWindow.webContents.on('before-input-event', preventBrowserZoom);
}

function showSettingsWindow() {
  if (zoomModeStarting) return

  withThrottle(() => {
    if (settingsWindow) {
      settingsWindow.focus();
    } else {
      createSettingsWindow();
    }

    if (drawingMode) {
      enablePointerMode()
    }
  });
}

function createSettingsWindow() {
  rawLog('Creating settings window...')

  let hasDevTools = false

  if (isDevelopment) {
    hasDevTools = true
  }

  settingsWindow = new BrowserWindow({
    show: false,
    width: 800,
    height: 605, // Expanded Toolbar: 549px + 36px header + 20px outer padding.
    useContentSize: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    autoHideMenuBar: true,
    webPreferences: {
      devTools: hasDevTools,
      nodeIntegration: false,
      preload: SETTINGS_WINDOW_PRELOAD_WEBPACK_ENTRY,
    }
  })
  settingsWindow.center();

  settingsWindow.loadURL(SETTINGS_WINDOW_WEBPACK_ENTRY)

  settingsWindow.on('minimize', (event) => {
    event.preventDefault()
  })

  settingsWindow.on('closed', () => {
    settingsWindow = null
  })

  settingsWindow.webContents.on('did-finish-load', () => {
    settingsWindow.show()
  })

  settingsWindow.webContents.setVisualZoomLevelLimits(1, 1);
  settingsWindow.webContents.on('before-input-event', preventBrowserZoom);
}

// Must be before "app.whenReady()"
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0); // return is forbidden in this context
}

app.on('second-instance', () => {
  if (!mainWindow) return

  enableDrawMode()
});

app.commandLine.appendSwitch('disable-pinch');

app.whenReady().then(() => {
  startScreenshotDirectoryAccess()
  launchTracker()

  hideDock()

  startAsHiddenCheck()

  logDisplays()

  createMainWindow()
  createExtendedToolbarWindow()
  createAlwaysOnWindow()

  tray = new Tray(getTrayIconPath())
  updateContextMenu()
  registerTrayActions()

  registerGlobalShortcuts()

  updateApp()
  setApplicationName()

  screen.on('display-added', handleDisplayChange)
  screen.on('display-removed', handleDisplayChange)
  screen.on('display-metrics-changed', handleDisplayChange)
})

app.on('before-quit', () => {
  isQuitting = true;
  flushExtendedToolbarPosition()
});

app.on('will-quit', () => {
  rawLog('Will quit app... (Unregister all shortcuts)')

  stopScreenshotDirectoryAccess()
  unRegisterGlobalShortcuts()
});

app.on('window-all-closed', () => {
  rawLog('All windows closed.')

  app.quit()
})

function startAsHiddenCheck() {
  if (safeWasOpenedAtLogin()) {
    startAsHidden = true
    return
  }

  if (store.get('starts_hidden')) {
    startAsHidden = true
    return
  }
}

function hideDock() {
  if (isMac) {
    app.dock.hide();
  }
}

function updateApp() {
  if (isLinux) return // Electron's autoUpdater does not support Linux.
  if (isMas) return // MAS builds do not provide autoUpdater;

  const { autoUpdater } = require('electron')
  const { updateElectronApp } = require('update-electron-app')

  autoUpdater.on('before-quit-for-update', () => {
    isQuitting = true;
    flushExtendedToolbarPosition()
  });

  updateElectronApp()
}

ipcMain.handle('get_app_version', () => {
  return app.getVersion();
});

ipcMain.handle('get_settings', () => {
  return {
    always_on_mode: store.get('always_on_mode'),
    show_whiteboard: store.get('show_whiteboard'),
    whiteboard_color: store.get('whiteboard_color'),
    whiteboard_layout: store.get('whiteboard_layout'),
    whiteboard_opacity: store.get('whiteboard_opacity'),
    whiteboard_style: store.get('whiteboard_style'),
    whiteboard_spacing: store.get('whiteboard_spacing'),
    show_tool_bar: store.get('show_tool_bar'),
    tool_bar_style: store.get('tool_bar_style'),
    tool_bar_orientation: store.get('tool_bar_orientation'),
    tool_bar_reversed: store.get('tool_bar_reversed'),
    show_drawing_border: store.get('show_drawing_border'),
    cute_cursor_mode: store.get('cute_cursor_mode'),
    pen_smoothing: store.get('pen_smoothing'),
    tool_bar_x: store.get('tool_bar_x'),
    tool_bar_y: store.get('tool_bar_y'),
    tool_bar_active_tool: store.get('tool_bar_active_tool'),
    tool_bar_active_color_index: store.get('tool_bar_active_color_index'),
    tool_bar_color_palette: store.get('tool_bar_color_palette'),
    tool_bar_active_weight_index: store.get('tool_bar_active_weight_index'),
    tool_bar_default_brush: store.get('tool_bar_default_brush'),
    tool_bar_default_figure: store.get('tool_bar_default_figure'),
    tool_bar_collapsed: store.get('tool_bar_collapsed'),

    tool_bar_show_brush: store.get('tool_bar_show_brush'),
    tool_bar_show_pen: store.get('tool_bar_show_pen'),
    tool_bar_show_fadepen: store.get('tool_bar_show_fadepen'),
    tool_bar_show_arrow: store.get('tool_bar_show_arrow'),
    tool_bar_show_flat_arrow: store.get('tool_bar_show_flat_arrow'),
    tool_bar_show_rectangle: store.get('tool_bar_show_rectangle'),
    tool_bar_show_diamond: store.get('tool_bar_show_diamond'),
    tool_bar_show_oval: store.get('tool_bar_show_oval'),
    tool_bar_show_line: store.get('tool_bar_show_line'),
    tool_bar_show_stamp: store.get('tool_bar_show_stamp'),
    tool_bar_show_text: store.get('tool_bar_show_text'),
    tool_bar_show_highlighter: store.get('tool_bar_show_highlighter'),
    tool_bar_show_laser: store.get('tool_bar_show_laser'),
    tool_bar_show_eraser: store.get('tool_bar_show_eraser'),
    tool_bar_show_clear_desk: store.get('tool_bar_show_clear_desk'),

    swap_colors_indexes: store.get('swap_colors_indexes'),
    fade_disappear_after_ms: store.get('fade_disappear_after_ms'),
    fade_out_duration_time_ms: store.get('fade_out_duration_time_ms'),
    laser_time: store.get('laser_time'),

    key_binding_show_hide_toolbar:    normalizeAcceleratorForUI(store.get('key_binding_show_hide_toolbar')),
    key_binding_show_hide_whiteboard: normalizeAcceleratorForUI(store.get('key_binding_show_hide_whiteboard')),
    key_binding_clear_desk:           normalizeAcceleratorForUI(store.get('key_binding_clear_desk')),
    key_binding_open_settings:        normalizeAcceleratorForUI(KEY_SETTINGS),
    key_binding_make_screenshot:      normalizeAcceleratorForUI(KEY_MAKE_SCREENSHOT),
    key_binding_start_zoom:           normalizeAcceleratorForUI(KEY_START_ZOOM),
  };
});

ipcMain.handle('set_settings', (_event, newSettings) => {
  rawLog('Updating settings from Renderer:')

  store.set({ ...store.store, ...newSettings })

  return null
});

ipcMain.handle('commit_toolbar_position', (_event, position) => {
  rawLog('Committing toolbar position from Renderer:')

  store.set({
    tool_bar_x: position.tool_bar_x,
    tool_bar_y: position.tool_bar_y,
  })

  return null
});

ipcMain.handle('close_app', () => {
  hideApp();

  return null
});

ipcMain.handle('toggle_draw_or_pointer_window', () => {
  toggleDrawOrPointerMode()

  return null
});

ipcMain.handle('open_settings', () => {
  showSettingsWindow()

  return null
});

ipcMain.handle('make_screenshot', () => {
  makeScreenshot()

  return null
});

ipcMain.handle('request_zoom_start', () => {
  startZoomMode()

  return null
});

ipcMain.handle('capture_zoom_image', () => {
  captureZoomImage()

  return null
});

ipcMain.handle('reject_zoom_start', () => {
  zoomModeStarting = false

  return null
});

ipcMain.handle('exit_zoom', () => {
  exitZoomMode()
  updateContextMenu()

  return null
});

ipcMain.handle('open_about', () => {
  showAboutWindow()

  return null
});

ipcMain.handle('open_notification', (_event, info) => {
  if (info.action === 'open_screenshot') {
    enablePointerMode()

    const screenshotDirectory = store.get('screenshot_directory')
    const filePath = path.join(screenshotDirectory, info.data)

    if (fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath)
    } else {
      shell.openPath(screenshotDirectory)
    }

    return null
  }

  if (info.action === 'open_security_preferences') {
    enablePointerMode()

    if (isMac) {
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
    }

    return null
  }

  if (info.action === 'open_settings') {
    showSettingsWindow()

    return null
  }
});

ipcMain.handle('reset_to_originals', () => {
  resetApp();

  return null
});

ipcMain.handle('get_configuration', () => {
  rawLog('Getting configuration...')

  return {
    app_version:                              app.getVersion(),

    show_drawing_border:                      store.get('show_drawing_border'),
    cute_cursor_mode:                         store.get('cute_cursor_mode'),
    pen_smoothing:                            store.get('pen_smoothing'),
    tool_bar_color_palette:                   store.get('tool_bar_color_palette'),
    swap_colors_indexes:                      store.get('swap_colors_indexes'),
    fade_disappear_after_ms:                  store.get('fade_disappear_after_ms'),
    fade_out_duration_time_ms:                store.get('fade_out_duration_time_ms'),
    laser_time:                               store.get('laser_time'),

    displays:                                 getAllDisplaysInfo(),
    drawing_monitor:                          store.get('drawing_monitor'),
    app_icon_color:                           store.get('app_icon_color'),
    launch_on_login:                          store.get('launch_on_login'),
    show_analytics_setting:                   isMas || isDevelopment,
    analytics_enabled:                        store.get('analytics_enabled'),
    starts_hidden:                            store.get('starts_hidden'),
    clear_drawings_on_hide:                   store.get('clear_drawings_on_hide'),
    disable_toolbar_in_pointer_mode:          store.get('disable_toolbar_in_pointer_mode'),
    tool_bar_style:                           store.get('tool_bar_style'),
    tool_bar_orientation:                     store.get('tool_bar_orientation'),

    tool_bar_show_brush:                      store.get('tool_bar_show_brush'),
    tool_bar_show_pen:                        store.get('tool_bar_show_pen'),
    tool_bar_show_fadepen:                    store.get('tool_bar_show_fadepen'),
    tool_bar_show_arrow:                      store.get('tool_bar_show_arrow'),
    tool_bar_show_flat_arrow:                 store.get('tool_bar_show_flat_arrow'),
    tool_bar_show_rectangle:                  store.get('tool_bar_show_rectangle'),
    tool_bar_show_diamond:                    store.get('tool_bar_show_diamond'),
    tool_bar_show_oval:                       store.get('tool_bar_show_oval'),
    tool_bar_show_line:                       store.get('tool_bar_show_line'),
    tool_bar_show_stamp:                      store.get('tool_bar_show_stamp'),
    tool_bar_show_text:                       store.get('tool_bar_show_text'),
    tool_bar_show_highlighter:                store.get('tool_bar_show_highlighter'),
    tool_bar_show_laser:                      store.get('tool_bar_show_laser'),
    tool_bar_show_eraser:                     store.get('tool_bar_show_eraser'),
    tool_bar_show_clear_desk:                 store.get('tool_bar_show_clear_desk'),

    screenshot_directory:                     getDisplayPath(store.get('screenshot_directory')),
    screenshot_directory_is_default:          getDisplayPath(store.get('screenshot_directory')) === getDisplayPath(schema.screenshot_directory.default),

    key_binding_show_hide_app:                normalizeAcceleratorForUI(store.get('key_binding_show_hide_app')),
    key_binding_show_hide_app_default:        normalizeAcceleratorForUI(schema.key_binding_show_hide_app.default),

    key_binding_show_hide_toolbar:            normalizeAcceleratorForUI(store.get('key_binding_show_hide_toolbar')),
    key_binding_show_hide_toolbar_default:    normalizeAcceleratorForUI(schema.key_binding_show_hide_toolbar.default),

    key_binding_show_hide_whiteboard:         normalizeAcceleratorForUI(store.get('key_binding_show_hide_whiteboard')),
    key_binding_show_hide_whiteboard_default: normalizeAcceleratorForUI(schema.key_binding_show_hide_whiteboard.default),

    key_binding_clear_desk:                   normalizeAcceleratorForUI(store.get('key_binding_clear_desk')),
    key_binding_clear_desk_default:           normalizeAcceleratorForUI(schema.key_binding_clear_desk.default),
  };
});

ipcMain.handle('choose_screenshot_directory', async () => {
  const screenshotDirectory = store.get('screenshot_directory')
  const fallbackDirrectory = app.getPath('pictures')
  const dialogOptions = {
    title: 'Choose screenshot folder',
    buttonLabel: 'Choose',
    properties: isMac ? ['openDirectory', 'createDirectory'] : ['openDirectory'],
    securityScopedBookmarks: isMas,
  }

  if (fs.existsSync(screenshotDirectory)) {
    dialogOptions.defaultPath = screenshotDirectory
  } else if (fs.existsSync(fallbackDirrectory)) {
    dialogOptions.defaultPath = fallbackDirrectory
  }

  try {
    const result = await dialog.showOpenDialog(settingsWindow, dialogOptions)
    if (result.canceled) return null

    const selectedDirectory = result.filePaths[0]

    if (isMas) {
      const bookmark = result.bookmarks?.[0]

      if (!bookmark) {
        throw new Error('Unable to remember access to this folder. Please choose the folder again.')
      }

      store.set('screenshot_directory_bookmark', bookmark)
      stopScreenshotDirectoryAccess()
      startScreenshotDirectoryAccess()
    }

    store.set('screenshot_directory', selectedDirectory)

    return {
      path: getDisplayPath(selectedDirectory),
      isDefault: getDisplayPath(selectedDirectory) === getDisplayPath(schema.screenshot_directory.default),
    }
  } catch (error) {
    dialog.showErrorBox('Unable to select screenshot folder', error.message)
    return null
  }
});

ipcMain.handle('reset_screenshot_directory', () => {
  store.reset('screenshot_directory', 'screenshot_directory_bookmark')
  stopScreenshotDirectoryAccess()

  return {
    path: getDisplayPath(store.get('screenshot_directory')),
    isDefault: true,
  }
});

ipcMain.handle('open_screenshot_directory', async () => {
  try {
    const screenshotDirectory = store.get('screenshot_directory')
    await fs.promises.mkdir(screenshotDirectory, { recursive: true })

    shell.openPath(screenshotDirectory)
  } catch (error) {
    dialog.showErrorBox('Unable to open screenshot folder', error.message)
  }

  return null
});

ipcMain.handle('can_register_shortcut', async (_event, key, value) => {
  rawLog('Checking shortcut:', key, value)

  if (!value) return { success: false, message: 'Empty shortcut' };

  const keys = value.split('+');
  const modifiers = ['Meta', 'Control', 'Alt', 'Shift'];
  const hasModifier = keys.some(key => modifiers.includes(key));
  const hasBaseKey = keys.some(key => !modifiers.includes(key));

  if (!hasModifier || !hasBaseKey) return { success: false, message: 'Use a shortcut like Ctrl+G' };

  const systemShortcuts = [
    // Render Window
    'Meta+C',
    'Control+C',
    'Meta+D',
    'Control+D',
    'Meta+V',
    'Control+V',
    'Meta+X',
    'Control+X',
    'Meta+Z',
    'Meta+Shift+Z',
    'Control+Z',
    'Control+Shift+Z',
    // Settings
    'Meta+,',
    'Control+,',
    // App Quit
    'Meta+Q',
    'Control+Q',
    // Main Window
    'Meta+W', // Close window
    'Control+W',
  ];

  if (systemShortcuts.includes(value)) return { success: false, message: 'Reserved app shortcut' };

  const shortcutsInUse = [
    store.get('key_binding_show_hide_app'),
    store.get('key_binding_show_hide_toolbar'),
    store.get('key_binding_show_hide_whiteboard'),
    store.get('key_binding_clear_desk'),
    KEY_MAKE_SCREENSHOT,
    KEY_START_ZOOM,
  ].filter(s => s && s !== KEY_NULL)

  const accelerator = deNormalizeAcceleratorFromUI(value)

  if (accelerator === store.get(key)) return { success: false, message: 'Shortcut unchanged' };
  if (shortcutsInUse.includes(accelerator)) return { success: false, message: 'Shortcut already in use' };

  if (key === 'key_binding_show_hide_app') {
    if (globalShortcut.isRegistered(accelerator)) return { success: false, message: 'Already registered by DrawPen' };

    try {
      const success = globalShortcut.register(accelerator, () => {});
      if (success) {
        globalShortcut.unregister(accelerator);

        return { success: true, message: 'Global registration available' };
      }

      return { success: false, message: 'Global shortcut unavailable' };
    } catch {
      return { success: false, message: 'Global shortcut check failed' };
    }
  }

  return { success: true, message: 'Local shortcut allowed' };
});

ipcMain.handle('set_shortcut', (_event, key, value) => {
  rawLog('Setting shortcut:', key, value)

  const accelerator = deNormalizeAcceleratorFromUI(value)

  unRegisterGlobalShortcuts()

  if (accelerator) {
    store.set(key, accelerator)
  } else {
    store.delete(key)
  }

  registerGlobalShortcuts();
  updateContextMenu()

  mainWindow.reload()

  return null
});

ipcMain.handle('set_launch_on_login', (_event, value) => {
  rawLog('Setting launch on login:', value)

  safeSetLoginItemSettings({ openAtLogin: value });

  store.set('launch_on_login', value)

  return null;
});

ipcMain.handle('set_analytics_enabled', (_event, value) => {
  rawLog('Setting usage analytics:', value)

  store.set('analytics_enabled', value)

  return null;
});

ipcMain.handle('set_starts_hidden', (_event, value) => {
  rawLog('Setting starts hidden:', value)

  store.set('starts_hidden', value)

  return null;
});

ipcMain.handle('set_clear_drawings_on_hide', (_event, value) => {
  rawLog('Setting clear drawings on hide:', value)

  store.set('clear_drawings_on_hide', value)

  return null;
});

ipcMain.handle('set_show_drawing_border', (_event, value) => {
  rawLog('Setting drawing border:', value)

  store.set('show_drawing_border', value)

  refreshSettingsInRenderer();
  refreshAlwaysOnSettingsInRenderer();

  return null;
});

ipcMain.handle('set_cute_cursor_mode', (_event, value) => {
  rawLog('Setting cute cursor mode:', value)

  store.set('cute_cursor_mode', value)

  refreshSettingsInRenderer();

  return null;
});

ipcMain.handle('set_pen_smoothing', (_event, value) => {
  rawLog('Setting pen smoothing:', value)

  store.set('pen_smoothing', value)

  refreshSettingsInRenderer();

  return null;
});

ipcMain.handle('set_swap_colors', (_event, value) => {
  rawLog('Setting swap colors:', value)

  store.set('swap_colors_indexes', value)

  refreshSettingsInRenderer();

  return null;
});

ipcMain.handle('set_toolbar_color', (_event, colorId, normalizedColor) => {
  rawLog('Setting toolbar color:', colorId, normalizedColor)

  store.set(`tool_bar_color_palette.${colorId}`, normalizedColor)

  refreshSettingsInRenderer();
  refreshAlwaysOnSettingsInRenderer();

  return null
});

ipcMain.handle('set_toolbar_visibility', (_event, options) => {
  rawLog('Setting toolbar visibility:', options)

  store.set(options)

  refreshSettingsInRenderer();

  return null
});

ipcMain.handle('set_fade_disappear_after_ms', (_event, value) => {
  rawLog('Setting fade disappear after:', value)

  store.set('fade_disappear_after_ms', value)

  mainWindow.reload()

  return null
});

ipcMain.handle('set_fade_out_duration_time_ms', (_event, value) => {
  rawLog('Setting fade out duration time:', value)

  store.set('fade_out_duration_time_ms', value)

  mainWindow.reload()

  return null
});

ipcMain.handle('set_laser_time', (_event, value) => {
  rawLog('Setting laser time:', value)

  store.set('laser_time', value)

  mainWindow.reload()

  return null
});

ipcMain.handle('set_app_icon_color', (_event, value) => {
  rawLog('Setting app icon color:', value)

  store.set('app_icon_color', value)

  tray.setImage(getTrayIconPath())
  return null;
});

ipcMain.handle('set_drawing_monitor', (_event, value) => {
  rawLog('Setting drawing monitor:', value)

  store.set('drawing_monitor', value)

  return null
});

ipcMain.handle('set_disable_toolbar_in_pointer_mode', (_event, value) => {
  rawLog('Setting disable toolbar in pointer mode:', value)

  store.set('disable_toolbar_in_pointer_mode', value)

  updateExternalToolbarVisibility()

  return null
});

ipcMain.handle('set_toolbar_style', (_event, value) => {
  rawLog('Setting toolbar style:', value)

  flushExtendedToolbarPosition()
  store.set('tool_bar_style', value)

  extendedToolbarWindow.setBounds(getExtendedToolbarWindowSize())
  extendedToolbarWindow.reload()
  mainWindow.reload()

  return null
});

ipcMain.handle('set_toolbar_orientation', (_event, value) => {
  rawLog('Setting toolbar orientation:', value)

  flushExtendedToolbarPosition()
  store.set('tool_bar_orientation', value)

  if (store.get('tool_bar_style') === 'compact') {
    extendedToolbarWindow.setBounds(getExtendedToolbarWindowSize())
    extendedToolbarWindow.reload()
  }

  mainWindow.reload()

  return null
});

ipcMain.handle('set_toolbar_reversed', (_event, value) => {
  rawLog('Setting toolbar reversed:', value)

  store.set('tool_bar_reversed', value)

  if (store.get('tool_bar_style') === 'compact') {
    extendedToolbarWindow.reload()
  }

  return null
});

ipcMain.handle('set_figures', (_event, figures) => {
  alwaysOnWindow.webContents.send('update_figures', figures)

  return null
});

function refreshSettingsInRenderer() {
  mainWindow.webContents.send('refresh_settings', {
    always_on_mode:            store.get('always_on_mode'),
    whiteboard_color:          store.get('whiteboard_color'),
    whiteboard_layout:         store.get('whiteboard_layout'),
    whiteboard_opacity:        store.get('whiteboard_opacity'),
    whiteboard_style:          store.get('whiteboard_style'),
    whiteboard_spacing:        store.get('whiteboard_spacing'),
    show_drawing_border:       store.get('show_drawing_border'),
    cute_cursor_mode:          store.get('cute_cursor_mode'),
    pen_smoothing:             store.get('pen_smoothing'),
    tool_bar_color_palette:    store.get('tool_bar_color_palette'),
    swap_colors_indexes:       store.get('swap_colors_indexes'),

    tool_bar_show_brush:       store.get('tool_bar_show_brush'),
    tool_bar_show_pen:         store.get('tool_bar_show_pen'),
    tool_bar_show_fadepen:     store.get('tool_bar_show_fadepen'),
    tool_bar_show_arrow:       store.get('tool_bar_show_arrow'),
    tool_bar_show_flat_arrow:  store.get('tool_bar_show_flat_arrow'),
    tool_bar_show_rectangle:   store.get('tool_bar_show_rectangle'),
    tool_bar_show_diamond:     store.get('tool_bar_show_diamond'),
    tool_bar_show_oval:        store.get('tool_bar_show_oval'),
    tool_bar_show_line:        store.get('tool_bar_show_line'),
    tool_bar_show_stamp:       store.get('tool_bar_show_stamp'),
    tool_bar_show_text:        store.get('tool_bar_show_text'),
    tool_bar_show_highlighter: store.get('tool_bar_show_highlighter'),
    tool_bar_show_laser:       store.get('tool_bar_show_laser'),
    tool_bar_show_eraser:      store.get('tool_bar_show_eraser'),
    tool_bar_show_clear_desk:  store.get('tool_bar_show_clear_desk'),
  })
}

function refreshAlwaysOnSettingsInRenderer() {
  alwaysOnWindow.webContents.send('refresh_always_on_settings', {
    show_drawing_border: store.get('show_drawing_border'),
    tool_bar_color_palette: store.get('tool_bar_color_palette'),
  })
}

function updateToolbarPositionInRenderer() {
  mainWindow.webContents.send('update_toolbar_position', {
    tool_bar_x:          store.get('tool_bar_x'),
    tool_bar_y:          store.get('tool_bar_y'),
  })
}

function registerGlobalShortcuts() {
  rawLog('REGISTER global shortcuts...')

  const keyApp = store.get('key_binding_show_hide_app')
  safeRegisterGlobalShortcut(keyApp, toggleDrawOrPointerMode)
}

function unRegisterGlobalShortcuts() {
  rawLog('UNREGISTER global shortcuts...')

  globalShortcut.unregisterAll();
}

function withThrottle(callback) {
  rawLog('withThrottle called...')

  const now = Date.now();
  if (now < lastShortcutTime + throttleDelay) return;
  lastShortcutTime = now;

  callback();
}

function toggleDrawOrPointerMode() {
  if (zoomModeStarting) return

  if (zoomMode) {
    exitZoomMode()
    updateContextMenu()
    return
  }

  withThrottle(() => {
    rawLog('Toggling draw mode...')

    if (drawingMode) {
      enablePointerMode()
      enableAlwaysOnMode() // Show after releaseFocusBack(), as app.hide() may hide the overlay on macOS.
    } else {
      enableDrawMode()
    }
  });
}

function enableDrawMode() {
  if (zoomModeStarting) return

  rawLog('Enable drawing mode...')

  exitZoomMode()
  flushExtendedToolbarPosition()

  showMainWindow()
  hideWindow(extendedToolbarWindow)
  hideWindow(alwaysOnWindow)

  drawingMode = true
  updateContextMenu()
}

function enablePointerMode() {
  if (zoomModeStarting) return

  rawLog('Enable pointer mode...')

  exitZoomMode()
  resetScreenOnHide()

  showExtendedToolbarWindow()
  hideWindow(mainWindow)

  drawingMode = false
  updateContextMenu()

  releaseFocusBack()
}

function enableAlwaysOnMode() {
  if (!store.get('always_on_mode')) return;

  rawLog('Enable always-on mode...')

  if (isDevelopment) { // In Dev we can resize main window manually
    alwaysOnWindow.setBounds(mainWindow.getBounds())
  }

  showWindow(alwaysOnWindow, { inactive: true })
}

function hideApp() {
  if (zoomModeStarting) return

  rawLog('Hiding app...')

  exitZoomMode()
  resetScreenOnHide()

  hideWindow(mainWindow)
  hideWindow(alwaysOnWindow)
  hideWindow(extendedToolbarWindow)

  drawingMode = false
  updateContextMenu()

  releaseFocusBack()
}

function resetScreenOnHide() {
  if (store.get('always_on_mode')) return;

  if (store.get('clear_drawings_on_hide')) {
    sendResetScreen();
  }
}

function handleDisplayChange() {
  store.delete('active_monitor_id')
  hideApp()
}

function updateExternalToolbarVisibility() {
  if (drawingMode) return;

  if (store.get('disable_toolbar_in_pointer_mode')) {
    hideWindow(extendedToolbarWindow)
    return
  }

  if (store.get('show_tool_bar')) {
    showExtendedToolbarWindow()
  } else {
    hideWindow(extendedToolbarWindow)
  }
}

function toggleToolbar() {
  withThrottle(() => {
    rawLog('Toggling toolbar...')

    store.set('show_tool_bar', !store.get('show_tool_bar'));
    mainWindow.webContents.send('toggle_toolbar') // Roundtrip request ...
  });
}

function toggleWhiteboard() {
  withThrottle(() => {
    rawLog('Toggling whiteboard...')

    store.set('show_whiteboard', !store.get('show_whiteboard'));
    mainWindow.webContents.send('toggle_whiteboard') // Roundtrip request ...
  });
}

function toggleAlwaysOnMode() {
  withThrottle(() => {
    rawLog('Toggling always-on mode...')

    store.set('always_on_mode', !store.get('always_on_mode'));

    refreshSettingsInRenderer();
  });
}

function resetApp() {
  if (zoomModeStarting) return

  withThrottle(() => {
    rawLog('Resetting app to original settings...')

    unRegisterGlobalShortcuts()

    const preservedUserId = store.get('user_id')

    store.clear()
    stopScreenshotDirectoryAccess()

    if (preservedUserId) {
      store.set('user_id', preservedUserId)
    }

    registerGlobalShortcuts()

    if (safeIsOpenAtLogin()) {
      safeSetLoginItemSettings({ openAtLogin: false });
    }

    tray.setImage(getTrayIconPath())

    extendedToolbarWindow.setBounds(getExtendedToolbarWindowSize())
    enablePointerMode()

    mainWindow.reload()
    extendedToolbarWindow.reload()
    alwaysOnWindow.reload()

    if (settingsWindow) {
      settingsWindow.reload()
    }
  })
}

function resetScreen() {
  withThrottle(sendResetScreen);
}

function sendResetScreen() {
  rawLog('Resetting screen...')

  mainWindow.webContents.send('reset_screen');
}

function toggleZoomMode() {
  if (zoomMode) {
    mainWindow.webContents.send('request_exit_zoom')
    return
  }

  startZoomMode()
}

function startZoomMode() {
  if (zoomMode || zoomModeStarting) return

  if (!drawingMode) {
    enableDrawMode()
  }

  zoomModeStarting = true
  mainWindow.webContents.send('prepare_zoom_capture')
}

function getInitialZoomPoint() {
  const cursor = screen.getCursorScreenPoint()
  const windowBounds = mainWindow.getBounds()

  return {
    x: Math.max(0, Math.min(windowBounds.width, cursor.x - windowBounds.x)),
    y: Math.max(0, Math.min(windowBounds.height, cursor.y - windowBounds.y)),
  }
}

async function captureZoomImage() {
  if (!zoomModeStarting) return

  try {
    const image = await captureMainWindowImage()

    const imageDataUrl = image.toDataURL()
    const initialZoomPoint = getInitialZoomPoint()

    if (!zoomModeStarting) return

    zoomModeStarting = false
    zoomMode = true
    updateContextMenu()

    mainWindow.webContents.send('show_zoom', {
      imageDataUrl: imageDataUrl,
      initialZoomPoint: initialZoomPoint,
    })
  } catch (error) {
    if (!zoomModeStarting && !zoomMode) return

    zoomModeStarting = false
    zoomMode = false
    updateContextMenu()

    mainWindow.webContents.send('stop_zoom')

    sendNotification({
      title: 'Zoom capture failed',
      body: error.message,
      button_label: isMac ? 'Settings' : null,
      button_action: isMac ? 'open_security_preferences' : null,
      button_data: null,
    })
  }
}

function exitZoomMode() {
  if (!zoomMode) return

  zoomMode = false
  mainWindow.webContents.send('stop_zoom')
}

function quitApp() {
  withThrottle(() => {
    rawLog('Quitting app...')

    app.quit();
  });
}

function screenshotTimecode4(date) {
  let value = date.getHours() * 3600 +
              date.getMinutes() * 60 +
              date.getSeconds(); // 0..86399

  let code = '';
  for (let i = 0; i < 4; i++) {
    code = String.fromCharCode(97 + (value % 26)) + code;
    value = Math.floor(value / 26);
  }

  return code;
}

function screenshotFilename(withUniqSuffix = false) {
  const date = new Date()

  const yyyy = date.getFullYear();
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  const dd = (date.getDate()).toString().padStart(2, '0');

  const code = screenshotTimecode4(date);
  const suffix = withUniqSuffix ? `-${Date.now()}` : '';

  return `DRWPN-${yyyy}${mm}${dd}-${code}${suffix}.png`;
}

async function captureDisplayImage(display) {
  if (isMac) {
    const status = systemPreferences.getMediaAccessStatus('screen')

    if (status !== 'granted') {
      // NOTE: Adds an app to Screen & System Audio Recording list
      try {
        await desktopCapturer.getSources({
          types: ['screen'],
          thumbnailSize: { width: 1, height: 1 },
        })
      } catch (_) {}

      throw new Error('Screen Recording permission is not granted.')
    }
  }

  const thumbnailSize = {
    width: Math.round(display.size.width * (display.scaleFactor || 1)),
    height: Math.round(display.size.height * (display.scaleFactor || 1)),
  }

  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize,
  })

  if (sources.length === 0) {
    throw new Error('No screen sources available for capture.')
  }

  const source =
    sources.find(item => String(item.display_id ?? item.displayId ?? '') === String(display.id)) ||
    sources.find(item => {
      const { width, height } = item.thumbnail.getSize()
      return width === thumbnailSize.width && height === thumbnailSize.height
    }) ||
    sources[0]

  const image = source.thumbnail

  if (!image || image.isEmpty()) {
    throw new Error('Could not capture the screen.')
  }

  return image
}

async function captureMainWindowImage() {
  const currentDisplay = getLockedMonitor() || getActiveMonitor() || getUnderCursorMonitor()
  const image = await captureDisplayImage(currentDisplay)

  const imageSize = image.getSize()
  const windowBounds = mainWindow.getBounds()

  const scale = imageSize.width / currentDisplay.bounds.width

  const cropX = Math.round((windowBounds.x - currentDisplay.bounds.x) * scale)
  const cropY = Math.round((windowBounds.y - currentDisplay.bounds.y) * scale)

  const cropWidth  = Math.round(windowBounds.width * scale)
  const cropHeight = Math.round(windowBounds.height * scale)

  return image.crop({
    x: cropX,
    y: cropY,
    width: cropWidth,
    height: cropHeight,
  })
}

function getDisplayPath(filePath) {
  if (!isMas) return filePath

  try {
    return fs.realpathSync(filePath)
  } catch {
    return filePath
  }
}

async function makeScreenshot() {
  if (zoomMode || zoomModeStarting) return

  if (!drawingMode) {
    enableDrawMode()
  }

  try {
    rawLog('Exporting as PNG...')

    const currentDisplay = getLockedMonitor() || getActiveMonitor() || getUnderCursorMonitor()
    const image = await captureDisplayImage(currentDisplay)
    const imagePng = image.toPNG()

    const screenshotDirectory = store.get('screenshot_directory')
    await fs.promises.mkdir(screenshotDirectory, { recursive: true })

    let screenshotName = screenshotFilename()
    let savePath = path.join(screenshotDirectory, screenshotName)

    if (fs.existsSync(savePath)) {
      screenshotName = screenshotFilename(true)
      savePath = path.join(screenshotDirectory, screenshotName)
    }

    mainWindow.webContents.send('screenshot_flash')

    await fs.promises.writeFile(savePath, imagePng)

    try {
      await clipboard.write([
        new ClipboardItem({ 'image/png': new Blob([imagePng], { type: 'image/png' }) }),
      ])
    } catch (_) {}

    sendNotification({
      title: `Click to open ${isMac ? 'in Finder' : 'folder'}`,
      body: getDisplayPath(savePath),
      button_label: 'Open',
      button_action: 'open_screenshot',
      button_data: screenshotName,
    });
  } catch (error) {
    const isDirectoryAccessError = isMas && ['EACCES', 'EPERM'].includes(error.code)

    sendNotification({
      title: 'Image export failed',
      body: isDirectoryAccessError ? 'Choose the screenshot folder again in Settings to allow DrawPen to access it.' : error.message,
      button_label: isMac ? 'Settings' : null,
      button_action: isMac ? (isDirectoryAccessError ? 'open_settings' : 'open_security_preferences') : null,
      button_data: null,
    });
  }
}

function startScreenshotDirectoryAccess() {
  if (!isMas) return
  if (releaseScreenshotDirectoryAccessFn) return

  const bookmark = store.get('screenshot_directory_bookmark')
  if (!bookmark) return

  try {
    releaseScreenshotDirectoryAccessFn = app.startAccessingSecurityScopedResource(bookmark)
  } catch (error) {
    rawLog('Unable to restore screenshot folder access:', error)
  }
}

function stopScreenshotDirectoryAccess() {
  if (!releaseScreenshotDirectoryAccessFn) return

  releaseScreenshotDirectoryAccessFn()
  releaseScreenshotDirectoryAccessFn = undefined
}

function sendNotification(data) {
  mainWindow.webContents.send('show_notification', data);
}

function hideWindow(targetWindow) {
  targetWindow.setOpacity(0)
  try {
    targetWindow.hide()
  } finally {
    targetWindow.setOpacity(1)
  }
}

function showWindow(targetWindow, { inactive = false } = {}) {
  targetWindow.setOpacity(0)

  try {
    if (inactive) {
      targetWindow.showInactive()
    } else {
      targetWindow.show()
    }
    targetWindow.moveTop()
  } finally {
    targetWindow.setOpacity(1)
  }
}

function releaseFocusBack() {
  if (!isMac) return;

  if (settingsWindow) {
    settingsWindow.focus()
    return
  }

  if (aboutWindow) {
    aboutWindow.focus()
    return
  }

  app.hide()
}

function storeToolbarPositionFromExtendedWindow() {
  const currentDisplay = getLockedMonitor() || getUnderToolbarMonitor()
  if (!currentDisplay) return;

  const { x: displayX, y: displayY } = currentDisplay.workArea
  const { x: extToolBarX, y: extToolBarY } = extendedToolbarWindow.getBounds()

  const toolBarX = extToolBarX - displayX + EXTENDED_TOOLBAR_WINDOW_MARGIN
  const toolBarY = extToolBarY - displayY + EXTENDED_TOOLBAR_WINDOW_MARGIN

  rawLog(`Update Toolbar: display: ${currentDisplay.id}, toolBarX: ${toolBarX}, toolBarY: ${toolBarY}`)

  store.set({
    tool_bar_x: toolBarX,
    tool_bar_y: toolBarY,
  });

  updateMainWindowPosition(currentDisplay)
}

function flushExtendedToolbarPosition() {
  if (!extendedToolbarPositionStoreTimeout) return;

  clearTimeout(extendedToolbarPositionStoreTimeout)
  extendedToolbarPositionStoreTimeout = null

  storeToolbarPositionFromExtendedWindow()
}

function scheduleStoreToolbarPositionFromExtendedWindow() {
  if (extendedToolbarPositionStoreTimeout) {
    clearTimeout(extendedToolbarPositionStoreTimeout)
  }

  extendedToolbarPositionStoreTimeout = setTimeout(() => {
    extendedToolbarPositionStoreTimeout = null
    storeToolbarPositionFromExtendedWindow()
  }, updateStoreDelay)
}

// - Enable Draw Mode (Click by Main Button or from Tray)
function showMainWindow() {
  if (isMac && app.isHidden()) {
    app.show()
  }

  const currentDisplay = getLockedMonitor() || getUnderToolbarMonitor() || getUnderCursorMonitor()

  updateMainWindowPosition(currentDisplay)

  showWindow(mainWindow)
}

function updateMainWindowPosition(display) {
  if (store.get('active_monitor_id') === display.id) {
    updateToolbarPositionInRenderer()
    return
  }

  if (alwaysOnWindow.isVisible()) {
    updateToolbarPositionInRenderer()
    return
  }

  mainWindow.setBounds(display.workArea)

  if (isDevelopment) {
    mainWindow.setBounds({
      width: 500,
      height: 500
    })
  }

  alwaysOnWindow.setBounds(mainWindow.getBounds())

  mainWindow.reload()

  store.set('active_monitor_id', display.id)
}

// - Cold Start
// - Enable Toolbar from Tray
// - Enable Pointer Mode (Click by Main Button or from Tray)
function showExtendedToolbarWindow() {
  if (store.get('disable_toolbar_in_pointer_mode')) return;
  if (!store.get('show_tool_bar')) return;

  const currentDisplay = getLockedMonitor() || getActiveMonitor() || getUnderCursorMonitor()

  updateExtendedToolbarWindowPosition(currentDisplay)

  showWindow(extendedToolbarWindow, { inactive: true })
}

function updateExtendedToolbarWindowPosition(display) {
  const { x: displayX, y: displayY } = display.workArea

  extendedToolbarWindow.setBounds({
    x: displayX + store.get('tool_bar_x') - EXTENDED_TOOLBAR_WINDOW_MARGIN,
    y: displayY + store.get('tool_bar_y') - EXTENDED_TOOLBAR_WINDOW_MARGIN,
  })
}

function getLockedMonitor() {
  const drawingMonitorOptions = store.get('drawing_monitor')

  if (drawingMonitorOptions.mode === 'fixed') {
    return screen.getAllDisplays().find(display => String(display.id) === drawingMonitorOptions.display_id)
  }

  return null
}

function getActiveMonitor() {
  const activeMonitorId = store.get('active_monitor_id')

  return screen.getAllDisplays().find(display => display.id === activeMonitorId)
}

function getUnderCursorMonitor() {
  return screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
}

function getUnderToolbarMonitor() {
  if (!extendedToolbarWindow.isVisible()) {
    return null
  }

  return screen.getDisplayMatching(extendedToolbarWindow.getBounds())
}

function getAllDisplaysInfo() {
  const allDisplays = screen.getAllDisplays()

  return allDisplays.map(display => {
    const displayName = display.label || `Display ${display.id}`
    const resolution = `${display.size.width}x${display.size.height}`

    return {
      id: String(display.id),
      label: `${displayName} (${resolution})`,
    }
  })
}

function logDisplays() {
  const displays = screen.getAllDisplays()
  const primaryDisplayId = screen.getPrimaryDisplay().id

  rawLog(`Connected displays: ${displays.length}`)

  displays.forEach((display, index) => {
    rawLog(`Display ${index + 1}:`, {
      id: display.id,
      label: display.label,
      primary: display.id === primaryDisplayId,
      internal: display.internal,
      size: display.size,
      bounds: display.bounds,
      workArea: display.workArea,
      scaleFactor: display.scaleFactor,
      rotation: display.rotation,
      displayFrequency: display.displayFrequency,
    })
  })
}

function preventBrowserZoom(event, input) {
  const eventKey = (input.key || '').toUpperCase();
  const ctrlOrMeta = input.control || input.meta;

  if (ctrlOrMeta && ['+', '=', '-', '0'].includes(eventKey)) {
    event.preventDefault();
  }
}

function normalizeAcceleratorForUI(value) {
  if (!value) return value;

  const target = (isMac) ? 'Meta' : 'Control';
  return value.replace('CmdOrCtrl', target);
}

function deNormalizeAcceleratorFromUI(value) {
  if (!value) return value;

  const target = (isMac) ? 'Meta' : 'Control';
  return value.replace(target, 'CmdOrCtrl');
}

function safeRegisterGlobalShortcut(accelerator, callback) {
  if (!accelerator || accelerator === KEY_NULL) {
    return
  }

  try {
    if (globalShortcut.isRegistered(accelerator)) {
      rawLog('Global shortcut already registered:', accelerator);
      return
    }

    const success = globalShortcut.register(accelerator, callback);
    if (!success) {
      rawLog('Failed to register global shortcut:', accelerator);
    }
  } catch (error) {
    rawLog('Error registering global shortcut:', accelerator, error);
  }
}

function setApplicationName() {
  if (isWin) {
    app.setAppUserModelId('com.squirrel.DrawPen.DrawPen');
  }
}

function safeWasOpenedAtLogin() {
  if (isLinux) return false; // Linux не підтримує login items

  try {
    return !!app.getLoginItemSettings().wasOpenedAtLogin;
  } catch (error) {
    return false;
  }
}

function safeIsOpenAtLogin() {
  if (isLinux) return false;

  try {
    return !!app.getLoginItemSettings().openAtLogin
  } catch (error) {
    return false
  }
}

function safeSetLoginItemSettings(settings) {
  if (isLinux) return;

  try {
    app.setLoginItemSettings(settings)
  } catch (error) {}
}

function launchTracker() {
  if (isDevelopment) { return }
  if (!store.get('analytics_enabled')) { return }

  try {
    const key = process.env.PUBLIC_POSTHOG_KEY;

    if (!key || key === 'undefined' || key === '') {
      return;
    }

    const posthog = new PostHog(key, {
      host: 'https://us.i.posthog.com',
      flushAt: 1
    })

    const { screenshot_directory, screenshot_directory_bookmark, ...analyticsConfig } = store.store

    posthog.capture({
      distinctId: store.get('user_id') || 'anonymous',
      event: 'app_launch',
      properties: {
        platform: 'app',

        app_version: app.getVersion(),

        os_platform: os.platform(),
        os_release:  os.release(),
        arch:        os.arch(),

        config: analyticsConfig,
      }
    })
  } catch (_) {}
}

function rawLog(message, ...args) {
  if (!isLoggingEnabled) { return }

  console.log(message, ...args);
}

process.on('uncaughtException', (error) => {
  console.log('[DRAWPEN:FATAL] uncaughtException', error)
  app.quit();
})

process.on('unhandledRejection', (reason) => {
  console.log('[DRAWPEN:FATAL] unhandledRejection', reason)
  app.quit();
})
