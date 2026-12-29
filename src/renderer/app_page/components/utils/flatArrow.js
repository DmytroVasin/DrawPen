import { distanceBetweenPoints, getQuadraticCurvePoint } from './general.js';
import { minFlatArrowLengthForMidPoint } from '../constants.js';

const minFlatArrowLength = 20;
const arrowHeadDirectionT = 0.8;
const arrowSetup = [
  { max_scale_length: 70,  max_head_len: 17, max_head_half: 8 },
  { max_scale_length: 92,  max_head_len: 24, max_head_half: 11 },
  { max_scale_length: 121, max_head_len: 33, max_head_half: 15 },
  { max_scale_length: 150, max_head_len: 42, max_head_half: 19 },
  { max_scale_length: 179, max_head_len: 51, max_head_half: 23 },
];

const getCenter = (pointA, pointB) => [
  (pointA[0] + pointB[0]) / 2,
  (pointA[1] + pointB[1]) / 2,
];

export const getCurvedArrowPoints = (points) => {
  if (points.length !== 2) return points;

  const [pointA, pointB] = points;
  const [centerX, centerY] = getCenter(pointA, pointB);

  const dx = pointB[0] - pointA[0];
  const dy = pointB[1] - pointA[1];

  const bendRatio = 0.2;

  const midPoint = [centerX + dy * bendRatio, centerY - dx * bendRatio];

  return [pointA, midPoint, pointB];
};

// Straight arrows store [A, B]. Only a curved arrow stores its middle dot.
export const getFlatArrowMidPoint = (points) => {
  if (points.length > 2) {
    return points[1];
  }

  const pointA = points[0];
  const pointB = points.at(-1);
  const length = distanceBetweenPoints(pointA, pointB);

  if (length < minFlatArrowLengthForMidPoint) return null;

  return getCenter(pointA, pointB);
};

// Both quadratic curves share a tangent at midPoint parallel to A → B.
const getCurves = (pointA, midPoint, pointB) => {
  const baseScale = 1 / 6;
  const offsetX = (pointB[0] - pointA[0]) * baseScale;
  const offsetY = (pointB[1] - pointA[1]) * baseScale;

  const firstControlPoint  = [midPoint[0] - offsetX, midPoint[1] - offsetY];
  const secondControlPoint = [midPoint[0] + offsetX, midPoint[1] + offsetY];

  return [
    [pointA,   firstControlPoint,  midPoint],
    [midPoint, secondControlPoint, pointB],
  ];
};

export const getFlatArrowGeometry = (figure) => {
  const { points, widthIndex } = figure;

  const pointA = points[0];
  const pointB = points.at(-1);

  const isCurvedArrow = points.length > 2;

  const lastSegmentStart = isCurvedArrow ? points[1] : pointA;
  const lastLength = distanceBetweenPoints(lastSegmentStart, pointB);

  let curves = [];
  let directionStart = lastSegmentStart;
  let rawLength = lastLength || 1;

  if (isCurvedArrow) {
    curves = getCurves(pointA, lastSegmentStart, pointB);
    const curvePoint = getQuadraticCurvePoint(...curves.at(-1), arrowHeadDirectionT);
    const curvePointDistance = distanceBetweenPoints(curvePoint, pointB);

    if (curvePointDistance > 0) {
      directionStart = curvePoint;
      rawLength = curvePointDistance;
    }
  }

  const cos = (pointB[0] - directionStart[0]) / rawLength;
  const sin = (pointB[1] - directionStart[1]) / rawLength;

  const length = Math.max(minFlatArrowLength, lastLength);
  let tip = pointB;

  if (!isCurvedArrow) {
    tip = [pointA[0] + length * cos, pointA[1] + length * sin];
  }

  const arrow = arrowSetup[widthIndex];
  const scaleFactor = Math.min(length / arrow.max_scale_length, 1);
  const headLen = arrow.max_head_len * scaleFactor;
  const headHalf = arrow.max_head_half * scaleFactor;
  const headBaseX = tip[0] - headLen * cos;
  const headBaseY = tip[1] - headLen * sin;

  const headTop    = [headBaseX + headHalf * sin, headBaseY - headHalf * cos];
  const headBottom = [headBaseX - headHalf * sin, headBaseY + headHalf * cos];

  return {
    start: pointA,
    tip,
    curves,
    headTop,
    headBottom,
  };
};
