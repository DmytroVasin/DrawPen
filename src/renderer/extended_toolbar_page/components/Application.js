import './Application.scss';

import React from 'react';
import ToolBar from './components/ToolBar.js';
import { MdOutlineClose } from "react-icons/md";
import { LuSquarePen } from "react-icons/lu";

const Icons = {
  PointerModeEnabled: LuSquarePen,
  Close: MdOutlineClose,
};

const Application = (settings) => {
  const initialToolbarStyle = settings.tool_bar_style
  const initialToolbarOrientation = settings.tool_bar_orientation
  const initialToolbarReversed = settings.tool_bar_reversed

  const handleEnableDrawMode = () => {
    invokeDrawMode();
  };

  const handleCloseToolBar = () => {
    invokeCloseApp();
  };

  const invokeDrawMode = () => {
    console.log('Renderer -> Main: Invoke Draw Mode');

    window.electronAPI.invokeDrawMode();
  }

  const invokeCloseApp = () => {
    console.log('Renderer -> Main: Invoke Close App');

    window.electronAPI.invokeCloseApp();
  }

  return (
    <ToolBar
      toolbarStyle={initialToolbarStyle}
      orientation={initialToolbarOrientation}
      isReversed={initialToolbarReversed}
      handleCloseToolBar={handleCloseToolBar}
      handleEnableDrawMode={handleEnableDrawMode}
      Icons={Icons}
    />
  );
};

export default Application;
