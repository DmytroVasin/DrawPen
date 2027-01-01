import { toolbarViewportMargin } from "../constants.js";
import { clamp } from "./general.js";

const STICKY_DISTANCE = 15;
const TOOLBAR_SIZES = {
  classic: {
    handleTravel: 0,
    horizontal: { width: 80, height: 72 },
    vertical: { width: 80, height: 72 },
  },
  compact: {
    handleTravel: 39, // ToolBar.scss: 32px button + 10px button padding + 1px inner handle padding - 4px outer handle padding.
    horizontal: { width: 63, height: 44 },
    vertical: { width: 44, height: 63 },
  },
};

const snapCoordinate = (value, minPosition, maxPosition) => {
  if (value < minPosition + STICKY_DISTANCE) return minPosition;
  if (value > maxPosition - STICKY_DISTANCE) return Math.max(minPosition, maxPosition);

  return Math.trunc(value);
};

const getMaxToolbarPosition = (viewport, toolbarStyle, orientation) => {
  const { width, height } = TOOLBAR_SIZES[toolbarStyle][orientation];

  return {
    x: viewport.width - toolbarViewportMargin - width,
    y: viewport.height - toolbarViewportMargin - height,
  };
};

export const fitPositionToViewport = ({ position, tail, isReversed, toolbarStyle, orientation }, viewport) => {
  const margin = toolbarViewportMargin;
  const { x: maxToolbarX, y: maxToolbarY } = getMaxToolbarPosition(viewport, toolbarStyle, orientation);

  const minX = margin + (isReversed ? tail.width : 0);
  const minY = margin + (isReversed ? tail.height : 0);
  const maxX = maxToolbarX - (isReversed ? 0 : tail.width);
  const maxY = maxToolbarY - (isReversed ? 0 : tail.height);

  // If the whole panel is larger than the viewport, keep the main button visible.
  const x = minX <= maxX ? clamp(position.x, minX, maxX) : clamp(position.x, margin, Math.max(margin, maxToolbarX));
  const y = minY <= maxY ? clamp(position.y, minY, maxY) : clamp(position.y, margin, Math.max(margin, maxToolbarY));

  return {
    x: Math.trunc(x),
    y: Math.trunc(y),
  };
};

export const calculateToolbarPosition = ({
  pointer,
  offset,
  isReversed,
  toolbarStyle,
  orientation,
  tail,
}, viewport) => {
  let axis
  let tailLength

  if (orientation === 'horizontal') {
    axis       = 'x';
    tailLength = tail.width;
  } else {
    axis       = 'y';
    tailLength = tail.height;
  }

  const margin = toolbarViewportMargin;
  const max = getMaxToolbarPosition(viewport, toolbarStyle, orientation);
  const position = {
    x: snapCoordinate(pointer.x - offset.x, margin, max.x),
    y: snapCoordinate(pointer.y - offset.y, margin, max.y),
  };

  const spaceBefore = position[axis] - margin;
  const spaceAfter = max[axis] - position[axis];

  if (isReversed && spaceBefore >= tailLength) return { position, offset, isReversed }; // The tail still fits on the left/top.
  if (!isReversed && spaceAfter >= tailLength) return { position, offset, isReversed }; // The tail still fits on the right/bottom.

  // Keep the grabbed point under the pointer when the handle changes sides.
  const { handleTravel } = TOOLBAR_SIZES[toolbarStyle];
  const mirroredOffset = offset[axis] + (isReversed ? -handleTravel : handleTravel);
  const mirroredCoordinate = snapCoordinate(pointer[axis] - mirroredOffset, margin, max[axis]);

  if (!isReversed && mirroredCoordinate - margin < tailLength) return { position, offset, isReversed }; // Neither side fits. Open right/down by default.

  position[axis] = mirroredCoordinate;

  return {
    position,
    offset: { ...offset, [axis]: mirroredOffset },
    isReversed: !isReversed,
  };
};

const humanizedKey = (key) => {
  const keyMap = {
    Meta: "⌘",
    Control: "⌃",
    Alt: "⌥",
    Shift: "⇧",
  };

  return keyMap[key] || key;
};

export const humanizedShortcut = (shortcut) => {
  if (!shortcut) return null
  if (shortcut === '[NULL]') return null

  return shortcut.split("+").map(humanizedKey).join("");
};
