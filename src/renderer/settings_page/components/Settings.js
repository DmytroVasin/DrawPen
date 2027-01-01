import React, { useState, useRef } from 'react';
import './Settings.scss';
import ShortcutRow from './ShortcutRow';
import ColorPicker from './ColorPicker';
import ToolbarCustomization from './ToolbarCustomization';
import {
  createApplicationColorList,
  timeStep,
  laserTimeMin,
  laserTimeMax,
  fadeDisappearAfterMin,
  fadeDisappearAfterMax,
  fadeOutDurationTimeMsMin,
  fadeOutDurationTimeMsMax,
  toolbarColorIds,
} from "../../app_page/components/constants.js";

import {
  IoRefreshCircleOutline,
  IoChevronDown,
  IoChevronForward,
  IoOptionsOutline,
  IoApps,
  IoWarningOutline,
} from "react-icons/io5";
import { HiSwitchHorizontal } from "react-icons/hi";
import { FaRegKeyboard, FaFont } from "react-icons/fa6";
import { FaPaintBrush, FaPencilAlt, FaHighlighter, FaRegSquare, FaRegCircle, FaArrowRight, FaLongArrowAltRight, FaEraser, FaRegTrashAlt, FaPlus, FaMinus } from "react-icons/fa";
import { AiOutlineLine } from "react-icons/ai";
import { GiLaserburn } from "react-icons/gi";
import { LuMonitor } from "react-icons/lu";
import FaMagicPencilAlt from "../../app_page/components/components/icons/FaMagicPencilAlt.js";
import FaRegDiamond from "../../app_page/components/components/icons/FaRegDiamond.js";
import StampIcon from "../../app_page/components/components/icons/StampIcon.js";

const Icons = {
  brush: FaPaintBrush,
  pen: FaPencilAlt,
  fadepen: FaMagicPencilAlt,
  arrow: FaArrowRight,
  flat_arrow: FaLongArrowAltRight,
  rectangle: FaRegSquare,
  diamond: FaRegDiamond,
  oval: FaRegCircle,
  line: AiOutlineLine,
  stamp: StampIcon,
  text: FaFont,
  highlighter: FaHighlighter,
  laser: GiLaserburn,
  eraser: FaEraser,
  clear_desk: FaRegTrashAlt,
  chevron_forward: IoChevronForward,
};

const Settings = (config) => {
  const [showDrawingBorder, setShowDrawingBorder] = useState(config.show_drawing_border);
  const [cuteCursorMode, setCuteCursorMode] = useState(config.cute_cursor_mode);
  const [penSmoothing, setPenSmoothing] = useState(config.pen_smoothing);
  const [appIconColor, setAppIconColor] = useState(config.app_icon_color);
  const [fadeDisappearAfterMs, setFadeDisappearAfterMs] = useState(config.fade_disappear_after_ms);
  const [fadeOutDurationTimeMs, setFadeOutDurationTimeMs] = useState(config.fade_out_duration_time_ms);
  const [laserTimeMs, setLaserTimeMs] = useState(config.laser_time);
  const [launchOnLogin, setLaunchOnLogin] = useState(config.launch_on_login);
  const [startsHidden, setStartsHidden] = useState(config.starts_hidden);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(config.analytics_enabled);
  const [clearDrawingsOnHide, setClearDrawingsOnHide] = useState(config.clear_drawings_on_hide);
  const [disableToolbarInPointerMode, setDisableToolbarInPointerMode] = useState(config.disable_toolbar_in_pointer_mode);
  const [toolbarStyle, setToolbarStyle] = useState(config.tool_bar_style);
  const [toolbarOrientation, setToolbarOrientation] = useState(config.tool_bar_orientation);
  const [screenshotDirectory, setScreenshotDirectory] = useState({ path: config.screenshot_directory, isDefault: config.screenshot_directory_is_default });

  const [showHideApp, setShowHideApp]               = useState({ accelerator: config.key_binding_show_hide_app,        init: config.key_binding_show_hide_app_default });
  const [showHideToolbar, setShowHideToolbar]       = useState({ accelerator: config.key_binding_show_hide_toolbar,    init: config.key_binding_show_hide_toolbar_default });
  const [showHideWhiteboard, setShowHideWhiteboard] = useState({ accelerator: config.key_binding_show_hide_whiteboard, init: config.key_binding_show_hide_whiteboard_default });
  const [clearDesk, setClearDesk]                   = useState({ accelerator: config.key_binding_clear_desk,           init: config.key_binding_clear_desk_default });

  const [mainColor, setMainColor]                     = useState(config.swap_colors_indexes[0]);
  const [secondaryColor, setSecondaryColor]           = useState(config.swap_colors_indexes[1]);
  const [drawingMonitor, setDrawingMonitor]           = useState(config.drawing_monitor);
  const [toolbarColorPalette, setToolbarColorPalette] = useState(config.tool_bar_color_palette);
  const [editingColorId, setEditingColorId]           = useState(null);

  const [toolbarOptions, setToolbarOptions] = useState({
    tool_bar_show_brush:       config.tool_bar_show_brush,
    tool_bar_show_pen:         config.tool_bar_show_pen,
    tool_bar_show_fadepen:     config.tool_bar_show_fadepen,
    tool_bar_show_arrow:       config.tool_bar_show_arrow,
    tool_bar_show_flat_arrow:  config.tool_bar_show_flat_arrow,
    tool_bar_show_rectangle:   config.tool_bar_show_rectangle,
    tool_bar_show_diamond:     config.tool_bar_show_diamond,
    tool_bar_show_oval:        config.tool_bar_show_oval,
    tool_bar_show_line:        config.tool_bar_show_line,
    tool_bar_show_stamp:       config.tool_bar_show_stamp,
    tool_bar_show_text:        config.tool_bar_show_text,
    tool_bar_show_highlighter: config.tool_bar_show_highlighter,
    tool_bar_show_laser:       config.tool_bar_show_laser,
    tool_bar_show_eraser:      config.tool_bar_show_eraser,
    tool_bar_show_clear_desk:  config.tool_bar_show_clear_desk,
  });

  const colorList = createApplicationColorList(toolbarColorPalette);
  const mainColorInfo = colorList[mainColor];
  const secondaryColorInfo = colorList[secondaryColor];

  const [activeTab, setActiveTab] = useState('shortcuts');
  const [toast, setToast] = useState(null);
  const toastIdRef = useRef(0);

  const displays = config.displays || [];
  const appVersion = config.app_version;

  const showToast = (message) => {
    toastIdRef.current += 1;

    setToast({ id: toastIdRef.current, message: message });
  };

  const handleToastAnimationEnd = (event) => {
    if (event.animationName === 'settingsToastOut') {
      setToast(null);
    }
  };

  const resetToOriginals = () => {
    window.electronAPI.resetToOriginals();
  }

  const selectTab = (tab) => {
    setEditingColorId(null);
    setToast(null);
    setActiveTab(tab);
  }

  const saveToolbarColor = (colorId, color) => {
    setToolbarColorPalette(prevToolbarColorPalette => ({ ...prevToolbarColorPalette, [colorId]: color }));
    setEditingColorId(null);

    window.electronAPI.setToolbarColor(colorId, color);
  }

  const applyToolbarVisibility = (allToolbarOptions, changedToolbarOptions) => {
    setToolbarOptions(allToolbarOptions);

    window.electronAPI.setToolbarVisibility(changedToolbarOptions);
  };

  const canRegisterShortcut = async (key, accelerator) => {
    return await window.electronAPI.canRegisterShortcut(key, accelerator);
  }

  const applyShortcut = (key, accelerator) => {
    window.electronAPI.setShortcut(key, accelerator);

    switch (key) {
      case 'key_binding_show_hide_app':
        setShowHideApp({ ...showHideApp, accelerator });
        break;
      case 'key_binding_show_hide_toolbar':
        setShowHideToolbar({ ...showHideToolbar, accelerator });
        break;
      case 'key_binding_show_hide_whiteboard':
        setShowHideWhiteboard({ ...showHideWhiteboard, accelerator });
        break;
      case 'key_binding_clear_desk':
        setClearDesk({ ...clearDesk, accelerator });
        break;
    }
  };

  const resetShortcut = (key) => {
    window.electronAPI.setShortcut(key, null);

    switch (key) {
      case 'key_binding_show_hide_app':
        setShowHideApp({ ...showHideApp, accelerator: showHideApp.init });
        break;
      case 'key_binding_show_hide_toolbar':
        setShowHideToolbar({ ...showHideToolbar, accelerator: showHideToolbar.init });
        break;
      case 'key_binding_show_hide_whiteboard':
        setShowHideWhiteboard({ ...showHideWhiteboard, accelerator: showHideWhiteboard.init });
        break;
      case 'key_binding_clear_desk':
        setClearDesk({ ...clearDesk, accelerator: clearDesk.init });
        break;
    }
  };

  const removeShortcut = (key) => {
    window.electronAPI.setShortcut(key, '[NULL]');

    switch (key) {
      case 'key_binding_show_hide_app':
        setShowHideApp({ ...showHideApp, accelerator: '[NULL]' });
        break;
      case 'key_binding_show_hide_toolbar':
        setShowHideToolbar({ ...showHideToolbar, accelerator: '[NULL]' });
        break;
      case 'key_binding_show_hide_whiteboard':
        setShowHideWhiteboard({ ...showHideWhiteboard, accelerator: '[NULL]' });
        break;
      case 'key_binding_clear_desk':
        setClearDesk({ ...clearDesk, accelerator: '[NULL]' });
        break;
    }
  };

  const toggleDrawingBorder = () => {
    const nextState = !showDrawingBorder;
    setShowDrawingBorder(nextState);

    window.electronAPI.setShowDrawingBorder(nextState);
  };

  const selectCuteCursorMode = (event) => {
    const mode = event.target.value;
    setCuteCursorMode(mode);

    window.electronAPI.setCuteCursorMode(mode);
  };

  const togglePenSmoothing = () => {
    const nextState = !penSmoothing;
    setPenSmoothing(nextState);

    window.electronAPI.setPenSmoothing(nextState);
  };

  const toggleLaunch = () => {
    const nextState = !launchOnLogin;
    setLaunchOnLogin(nextState);

    window.electronAPI.setLaunchOnLogin(nextState);
  };

  const toggleAnalytics = () => {
    const nextState = !analyticsEnabled;
    setAnalyticsEnabled(nextState);

    window.electronAPI.setAnalyticsEnabled(nextState);
  };

  const toggleStartsHidden = () => {
    const nextState = !startsHidden;
    setStartsHidden(nextState);

    window.electronAPI.setStartsHidden(nextState);
  };

  const toggleClearDrawingsOnHide = () => {
    const nextState = !clearDrawingsOnHide;
    setClearDrawingsOnHide(nextState);

    window.electronAPI.setClearDrawingsOnHide(nextState);
  };

  const toggleDisableToolbarInPointerMode = () => {
    const nextState = !disableToolbarInPointerMode;
    setDisableToolbarInPointerMode(nextState);

    window.electronAPI.setDisableToolbarInPointerMode(nextState);
  };

  const selectAppIconColor = (event) => {
    const iconColor = event.target.value;
    setAppIconColor(iconColor);

    window.electronAPI.setAppIconColor(iconColor);
  }

  const selectToolbarStyle = (event) => {
    const toolbarStyle = event.target.value;
    setToolbarStyle(toolbarStyle);

    window.electronAPI.setToolbarStyle(toolbarStyle);
  }

  const selectToolbarOrientation = (event) => {
    const orientation = event.target.value;
    setToolbarOrientation(orientation);

    window.electronAPI.setToolbarOrientation(orientation);
  }

  const applyLaserTime = (value) => {
    const newLaserTimeMs = Math.min(laserTimeMax, Math.max(laserTimeMin, Number(value)))

    if (newLaserTimeMs === laserTimeMs) return

    setLaserTimeMs(newLaserTimeMs)
    window.electronAPI.setLaserTimeMs(newLaserTimeMs)
  }

  const applyFadeDisappearAfter = (value) => {
    const ms = Math.min(fadeDisappearAfterMax, Math.max(fadeDisappearAfterMin, Number(value)))

    if (ms === fadeDisappearAfterMs) return

    setFadeDisappearAfterMs(ms)
    window.electronAPI.setFadeDisappearAfterMs(ms)
  }

  const applyFadeOutDurationTimeMs = (value) => {
    const ms = Math.min(fadeOutDurationTimeMsMax, Math.max(fadeOutDurationTimeMsMin, Number(value)))

    if (ms === fadeOutDurationTimeMs) return

    setFadeOutDurationTimeMs(ms)
    window.electronAPI.setFadeOutDurationTimeMs(ms)
  }

  const nextMainColor = () => {
    const nextColor = (mainColor + 1) % colorList.length;
    setMainColor(nextColor);

    window.electronAPI.setSwapColors([nextColor, secondaryColor]);
  }

  const nextSecondaryColor = () => {
    const nextColor = (secondaryColor + 1) % colorList.length;
    setSecondaryColor(nextColor);

    window.electronAPI.setSwapColors([mainColor, nextColor]);
  }

  const selectDrawingMonitor = (event) => {
    const value = event.target.value;
    let newMonitor = {
      mode: 'auto' ,
      display_id: null,
      label: null
    };

    const display = displays.find(display => display.id === value);
    if (display) {
      newMonitor = {
        mode: 'fixed',
        display_id: value,
        label: display.label
      };
    }

    setDrawingMonitor(newMonitor);
    window.electronAPI.setDrawingMonitor(newMonitor);
  }

  const resetScreenshotDirectory = async () => {
    const directory = await window.electronAPI.resetScreenshotDirectory();
    if (!directory) return;

    const { path, isDefault } = directory;
    setScreenshotDirectory({ path, isDefault });
  }

  const chooseScreenshotDirectory = async () => {
    const directory = await window.electronAPI.chooseScreenshotDirectory();
    if (!directory) return;

    const { path, isDefault } = directory;
    setScreenshotDirectory({ path, isDefault });
  }

  const openScreenshotDirectory = () => {
    window.electronAPI.openScreenshotDirectory();
  }

  const openAbout = () => {
    window.electronAPI.openAbout();
  }

  return (
    <div className="settings-page">
      {
        toast && (
          <div
            key={toast.id}
            className="settings-toast"
            onAnimationEnd={handleToastAnimationEnd}
          >
            <IoWarningOutline className="icon" />
            <div>{toast.message}</div>
          </div>
        )
      }

      <div className="settings-sidebar-wrapper">
        <div className="settings-sidebar">
          <div
            className={`settings-sidebar-item ${activeTab === 'shortcuts' ? 'active' : ''}`}
            onClick={() => selectTab('shortcuts')}
          >
            <FaRegKeyboard className="icon" />
            Shortcuts
          </div>

          <div
            className={`settings-sidebar-item ${activeTab === 'appearance' ? 'active' : ''}`}
            onClick={() => selectTab('appearance')}
          >
            <LuMonitor className="icon" />
            Appearance
          </div>

          <div
            className={`settings-sidebar-item ${activeTab === 'toolbar' ? 'active' : ''}`}
            onClick={() => selectTab('toolbar')}
          >
            <IoOptionsOutline className="icon" />
            Toolbar
          </div>

          <div
            className={`settings-sidebar-item ${activeTab === 'application' ? 'active' : ''}`}
            onClick={() => selectTab('application')}
          >
            <IoApps className="icon" />
            Application
          </div>

          <div className="settings-sidebar-version" onClick={openAbout}>
            DrawPen {appVersion}
          </div>
        </div>
      </div>

      <div className="settings-container-wrapper">
        {activeTab === 'shortcuts' && (
          <div className="settings-container">
            <div className="settings-header">
              <div className="settings-title">Shortcuts</div>
            </div>

            <div className="settings-content">
              <div className="settings-section">

                <ShortcutRow
                  title="Show/Hide App"
                  description="Toggles the main application window"
                  hint="Global shortcut"
                  shortcut={showHideApp}
                  onCheck={(acc) => canRegisterShortcut('key_binding_show_hide_app', acc)}
                  onChange={(acc) => applyShortcut('key_binding_show_hide_app', acc)}
                  onReset={() => resetShortcut('key_binding_show_hide_app')}
                  onRemove={() => removeShortcut('key_binding_show_hide_app')}
                  onError={showToast}
                />

                <ShortcutRow
                  title="Show/Hide Toolbar"
                  description="Toggles the floating toolbar"
                  shortcut={showHideToolbar}
                  onCheck={(acc) => canRegisterShortcut('key_binding_show_hide_toolbar', acc)}
                  onChange={(acc) => applyShortcut('key_binding_show_hide_toolbar', acc)}
                  onReset={() => resetShortcut('key_binding_show_hide_toolbar')}
                  onRemove={() => removeShortcut('key_binding_show_hide_toolbar')}
                  onError={showToast}
                />

                <ShortcutRow
                  title="Show/Hide Whiteboard"
                  description="Toggles the whiteboard overlay"
                  shortcut={showHideWhiteboard}
                  onCheck={(acc) => canRegisterShortcut('key_binding_show_hide_whiteboard', acc)}
                  onChange={(acc) => applyShortcut('key_binding_show_hide_whiteboard', acc)}
                  onReset={() => resetShortcut('key_binding_show_hide_whiteboard')}
                  onRemove={() => removeShortcut('key_binding_show_hide_whiteboard')}
                  onError={showToast}
                />

                <ShortcutRow
                  title="Clear Desk"
                  description="Clears all drawings from the whiteboard"
                  shortcut={clearDesk}
                  onCheck={(acc) => canRegisterShortcut('key_binding_clear_desk', acc)}
                  onChange={(acc) => applyShortcut('key_binding_clear_desk', acc)}
                  onReset={() => resetShortcut('key_binding_clear_desk')}
                  onRemove={() => removeShortcut('key_binding_clear_desk')}
                  onError={showToast}
                />

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Color Swap</div>
                    <div className="settings-item-description">Press X to switch colors</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="color-swatches">
                      <button
                        type="button"
                        onClick={nextMainColor}
                        className={`color-swatch ${mainColorInfo.isRainbow ? 'color-rainbow' : ''}`}
                        style={{ backgroundColor: mainColorInfo.color }}
                        title={mainColorInfo.title}
                      />

                      <HiSwitchHorizontal className="icon icon--disabled" />

                      <button
                        type="button"
                        onClick={nextSecondaryColor}
                        className={`color-swatch ${secondaryColorInfo.isRainbow ? 'color-rainbow' : ''}`}
                        style={{ backgroundColor: secondaryColorInfo.color }}
                        title={secondaryColorInfo.title}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className="settings-container">
            <div className="settings-header">
              <div className="settings-title">Appearance</div>
            </div>

            <div className="settings-content">
              <div className="settings-section">

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Hide Drawing Border</div>
                  </div>

                  <div className="settings-item-control">
                    <div
                      className={`toggle ${showDrawingBorder ? '' : 'active'}`}
                      onClick={toggleDrawingBorder}
                    ></div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Cute Cursor</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="selectbar-container">
                      <select
                        className="selectbar"
                        value={cuteCursorMode}
                        onChange={selectCuteCursorMode}
                      >
                        <option value="permanent">Permanent</option>
                        <option value="fade">Auto-Fade</option>
                        <option value="dot">Dot</option>
                        <option value="hidden">Hidden</option>
                      </select>

                      <div className="selectbar-arrow">
                        <IoChevronDown className="icon" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Hide Extended Toolbar</div>
                    <div className="settings-item-description">Affects only Pointer Mode</div>
                  </div>

                  <div className="settings-item-control">
                    <div
                      className={`toggle ${disableToolbarInPointerMode ? 'active' : ''}`}
                      onClick={toggleDisableToolbarInPointerMode}
                    ></div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Smooth Strokes</div>
                    <div className="settings-item-description">Filters out tiny movements after drawing</div>
                  </div>

                  <div className="settings-item-control">
                    <div
                      className={`toggle ${penSmoothing ? 'active' : ''}`}
                      onClick={togglePenSmoothing}
                    ></div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Clear drawings on hide</div>
                  </div>

                  <div className="settings-item-control">
                    <div
                      className={`toggle ${clearDrawingsOnHide ? 'active' : ''}`}
                      onClick={toggleClearDrawingsOnHide}
                    ></div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Fade Pen start delay</div>
                    <div className="settings-item-description">Press SPACE to pause the timer</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="stepper-container">
                      <div className="stepper-button" onClick={() => applyFadeDisappearAfter(fadeDisappearAfterMs - timeStep)}>
                        <FaMinus className="stepper-button--icon" />
                      </div>
                      <div className="stepper-value">{fadeDisappearAfterMs / 1000}s</div>
                      <div className="stepper-button" onClick={() => applyFadeDisappearAfter(fadeDisappearAfterMs + timeStep)}>
                        <FaPlus className="stepper-button--icon" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item--nested">
                  <div className="settings-item">
                    <div className="settings-item--forward">
                      <IoChevronForward className="icon" />
                    </div>

                    <div className="settings-item-info">
                      <div className="settings-item-title">Fade-out duration</div>
                      <div className="settings-item-description">Duration of the fade animation</div>
                    </div>

                    <div className="settings-item-control">
                      <div className="stepper-container">
                        <div className="stepper-button" onClick={() => applyFadeOutDurationTimeMs(fadeOutDurationTimeMs - timeStep)}>
                          <FaMinus className="stepper-button--icon" />
                        </div>
                        <div className="stepper-value">{fadeOutDurationTimeMs / 1000}s</div>
                        <div className="stepper-button" onClick={() => applyFadeOutDurationTimeMs(fadeOutDurationTimeMs + timeStep)}>
                          <FaPlus className="stepper-button--icon" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Laser Duration</div>
                    <div className="settings-item-description">Adjust how long the laser remains on screen</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="stepper-container">
                      <div className="stepper-button" onClick={() => applyLaserTime(laserTimeMs - timeStep)}>
                        <FaMinus className="stepper-button--icon" />
                      </div>
                      <div className="stepper-value">{laserTimeMs / 1000}s</div>
                      <div className="stepper-button" onClick={() => applyLaserTime(laserTimeMs + timeStep)}>
                        <FaPlus className="stepper-button--icon" />
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {activeTab === 'toolbar' && (
          <div className="settings-container">
            <div className="settings-header">
              <div className="settings-title">Toolbar</div>
            </div>

            <div className="settings-content">
              <div className="settings-section">

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Colors</div>
                  </div>

                  <div className="settings-item-control">
                    <ul className="toolbar-colors-control">
                      {toolbarColorIds.map((colorId) => {
                        const color = toolbarColorPalette[colorId];
                        const colorTitle = colorList.find((colorInfo) => colorInfo.id === colorId).title;
                        const isEditing = editingColorId === colorId;

                        return (
                          <li
                            key={colorId}
                            className={`toolbar-color-slot-anchor ${isEditing ? 'active' : ''}`}
                          >
                            <button
                              type="button"
                              className="toolbar-color-slot"
                              style={{ backgroundColor: color }}
                              onClick={() => setEditingColorId(isEditing ? null : colorId)}
                              title={colorTitle}
                            />

                            {isEditing && (
                              <ColorPicker
                                initialColor={color}
                                onCancel={() => setEditingColorId(null)}
                                onSave={(nextColor) => saveToolbarColor(colorId, nextColor)}
                              />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <ToolbarCustomization
                  toolbarOptions={toolbarOptions}
                  onChange={applyToolbarVisibility}
                  onError={showToast}
                  Icons={Icons}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'application' && (
          <div className="settings-container">
            <div className="settings-header">
              <div className="settings-title">Application</div>
            </div>

            <div className="settings-content">
              <div className="settings-section">

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">App Icon Color</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="selectbar-container">
                      <select
                        className="selectbar"
                        value={appIconColor}
                        onChange={selectAppIconColor}
                      >
                        <option value="default">Default</option>
                        <option value="white">White</option>
                        <option value="black">Black</option>
                      </select>

                      <div className="selectbar-arrow">
                        <IoChevronDown className="icon" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Toolbar Style</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="selectbar-container">
                      <select
                        className="selectbar"
                        value={toolbarStyle}
                        onChange={selectToolbarStyle}
                      >
                        <option value="classic">Classic</option>
                        <option value="compact">Compact</option>
                      </select>

                      <div className="selectbar-arrow">
                        <IoChevronDown className="icon" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Toolbar Orientation</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="selectbar-container">
                      <select
                        className="selectbar"
                        value={toolbarOrientation}
                        onChange={selectToolbarOrientation}
                      >
                        <option value="horizontal">Horizontal</option>
                        <option value="vertical">Vertical</option>
                      </select>

                      <div className="selectbar-arrow">
                        <IoChevronDown className="icon" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Lock drawing monitor</div>
                  </div>

                  <div className="settings-item-control">
                    <div className="selectbar-container">
                      <select
                        className="selectbar"
                        value={drawingMonitor.display_id || 'auto'}
                        onChange={selectDrawingMonitor}
                      >
                        <option value="auto">Auto</option>
                        {
                          displays.map(display => (
                            <option key={display.id} value={display.id}>{display.label}</option>
                          ))
                        }

                        {
                          drawingMonitor.mode === 'fixed' &&
                          !displays.find(display => display.id === drawingMonitor.display_id) &&
                            (
                              <option disabled value={drawingMonitor.display_id}>
                                {drawingMonitor.label} (disconnected)
                              </option>
                            )
                        }
                      </select>

                      <div className="selectbar-arrow">
                        <IoChevronDown className="icon" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Starts hidden on launch</div>
                  </div>

                  <div className="settings-item-control">
                    <div
                      className={`toggle ${startsHidden ? 'active' : ''}`}
                      onClick={toggleStartsHidden}
                    ></div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Launch on system startup</div>
                  </div>

                  <div className="settings-item-control">
                    <div
                      className={`toggle ${launchOnLogin ? 'active' : ''}`}
                      onClick={toggleLaunch}
                    ></div>
                  </div>
                </div>

                {
                  config.show_analytics_setting && (
                    <div className="settings-item">
                      <div className="settings-item-info">
                        <div className="settings-item-title">Usage Analytics</div>
                        <div className="settings-item-description">Share usage and system information to help improve the app</div>
                      </div>

                      <div className="settings-item-control">
                        <div
                          className={`toggle ${analyticsEnabled ? 'active' : ''}`}
                          onClick={toggleAnalytics}
                        ></div>
                      </div>
                    </div>
                  )
                }

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Save screenshots to</div>
                    <div className="settings-item-description" title={screenshotDirectory.path}>{screenshotDirectory.path}</div>
                  </div>

                  <div className="settings-item-control">
                    {
                      !screenshotDirectory.isDefault && <IoRefreshCircleOutline className="icon" title="Reset to default" onClick={resetScreenshotDirectory} />
                    }
                    <div className="buttons-group">
                      <button className="button" onClick={openScreenshotDirectory}>Open</button>
                      <button className="button" onClick={chooseScreenshotDirectory}>Choose…</button>
                    </div>
                  </div>
                </div>

                <div className="settings-item">
                  <div className="settings-item-info">
                    <div className="settings-item-title">Reset to defaults</div>
                  </div>

                  <div className="settings-item-control">
                    <button className="button" onClick={resetToOriginals}>Reset All</button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
