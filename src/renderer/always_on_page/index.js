import {
  drawPen,
  drawRainbowPen,
  drawHighlighter,
  drawRainbowHighlighter,
  drawFlatArrow,
  drawLine,
  drawRectangle,
  drawDiamond,
  drawOval,
  drawText,
} from '../app_page/components/components/drawer/figures.js';
import { drawArrow } from '../app_page/components/components/drawer/arrow.js';
import { drawStamp } from '../app_page/components/components/drawer/stamp.js';
import { createApplicationColorList } from '../app_page/components/constants.js';

console.log('[DRAWPEN]: Always-on page loading...');

const zoneBorders = document.getElementById('zone_borders');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const offscreenCanvas = document.createElement('canvas');
const offCtx = offscreenCanvas.getContext('2d');

let allFigures = [];
let colorList;

const updateRainbowColorDeg = () => {};

const draw = () => {
  if (!colorList) return;

  const dpr = window.devicePixelRatio || 1;

  const width = Math.floor(window.innerWidth * dpr);
  const height = Math.floor(window.innerHeight * dpr);

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;

    offscreenCanvas.width = width;
    offscreenCanvas.height = height;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  allFigures.forEach((figure) => {
    if (['brush', 'pen'].includes(figure.type)) {
      if (colorList[figure.colorIndex].isRainbow) {
        drawRainbowPen(ctx, offscreenCanvas, figure, updateRainbowColorDeg)
      } else {
        drawPen(ctx, figure, colorList)
      }
    }

    if (figure.type === 'highlighter') {
      if (colorList[figure.colorIndex].isRainbow) {
        drawRainbowHighlighter(ctx, offscreenCanvas, figure, updateRainbowColorDeg)
      } else {
        drawHighlighter(ctx, figure, colorList)
      }
    }

    if (figure.type === 'arrow') {
      drawArrow(ctx, offscreenCanvas, figure, updateRainbowColorDeg, colorList);
    }

    if (figure.type === 'flat_arrow') {
      drawFlatArrow(ctx, figure, updateRainbowColorDeg, colorList)
    }

    if (figure.type === 'line') {
      drawLine(ctx, figure, updateRainbowColorDeg, colorList)
    }

    if (figure.type === 'rectangle') {
      drawRectangle(ctx, figure, updateRainbowColorDeg, colorList)
    }

    if (figure.type === 'diamond') {
      drawDiamond(ctx, figure, updateRainbowColorDeg, colorList)
    }

    if (figure.type === 'oval') {
      drawOval(ctx, figure, updateRainbowColorDeg, colorList)
    }

    if (figure.type === 'stamp') {
      drawStamp(ctx, offscreenCanvas, figure, updateRainbowColorDeg, colorList);
    }

    if (figure.type === 'text') {
      drawText(ctx, figure, updateRainbowColorDeg, false, null, colorList)
    }
  });
};

const handleRefreshAlwaysOnSettings = (settings) => {
  zoneBorders.hidden = !settings.show_drawing_border;
  colorList = createApplicationColorList(settings.tool_bar_color_palette);

  draw();
};

window.electronAPI.onUpdateFigures((figures) => {
  allFigures = figures;

  draw();
});

window.electronAPI.onRefreshAlwaysOnSettings(handleRefreshAlwaysOnSettings);

// Just to be sure
window.addEventListener('resize', draw);
document.fonts.load('20px Excalifont').then(draw);
