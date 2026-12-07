import { Dimensions, PixelRatio } from 'react-native';

const { width, height } = Dimensions.get('window');

const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

const shortDimension = Math.min(width, height);
const longDimension = Math.max(width, height);

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const widthRatio = clamp(shortDimension / guidelineBaseWidth, 0.85, 1.15);
const heightRatio = clamp(longDimension / guidelineBaseHeight, 0.8, 1.15);

const toPixel = (value: number) => PixelRatio.roundToNearestPixel(value);

export const SCREEN_WIDTH = shortDimension;
export const SCREEN_HEIGHT = longDimension;
export const isSmallDevice = shortDimension <= 360;
export const isLargeDevice = shortDimension >= 414;

export const MAX_FONT_SCALE = 1.2;

export const scale = (size: number) => toPixel(size * widthRatio);
export const verticalScale = (size: number) => toPixel(size * heightRatio);
export const moderateScale = (size: number, factor: number = 0.5) => toPixel(size + (size * widthRatio - size) * factor);
export const moderateVerticalScale = (size: number, factor: number = 0.5) =>
  toPixel(size + (size * heightRatio - size) * factor);

export const fontScale = (size: number, min: number = size * 0.9, max: number = size * 1.12) =>
  toPixel(clamp(moderateScale(size, 0.4), min, max));

export const clampedScale = (size: number, min: number, max: number) => clamp(scale(size), min, max);

export const widthPercent = (percent: number, max?: number) => {
  const value = toPixel((shortDimension * percent) / 100);
  return max !== undefined ? Math.min(value, max) : value;
};
