import { useMemo } from "react";
import { Dimensions, PixelRatio, Platform, StatusBar, useWindowDimensions } from "react-native";
import { initialWindowMetrics } from "react-native-safe-area-context";

const { width, height } = Dimensions.get("window");

const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

const shortDimension = Math.min(width, height);
const longDimension = Math.max(width, height);

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const widthRatio = clamp(shortDimension / guidelineBaseWidth, 0.85, 1.12);
const heightRatio = clamp(longDimension / guidelineBaseHeight, 0.8, 1.12);

const toPixel = (value: number) => PixelRatio.roundToNearestPixel(value);

export const SCREEN_WIDTH = shortDimension;
export const SCREEN_HEIGHT = longDimension;
export const isSmallDevice = shortDimension <= 360;
export const isLargeDevice = shortDimension >= 414;
export const isTabletDevice = shortDimension >= 600;

export const MAX_FONT_SCALE = 1.1;

export const scale = (size: number) => toPixel(size * widthRatio);
export const verticalScale = (size: number) => toPixel(size * heightRatio);
export const moderateScale = (size: number, factor: number = 0.5) =>
  toPixel(size + (size * widthRatio - size) * factor);
export const moderateVerticalScale = (size: number, factor: number = 0.5) =>
  toPixel(size + (size * heightRatio - size) * factor);

export const fontScale = (size: number, min: number = size * 0.88, max: number = size * 1.08) =>
  toPixel(clamp(moderateScale(size, 0.35), min, max));

export const clampedScale = (size: number, min: number, max: number) => clamp(scale(size), min, max);

export const widthPercent = (percent: number, max?: number) => {
  const value = toPixel((shortDimension * percent) / 100);
  return max !== undefined ? Math.min(value, max) : value;
};

export const HEADER_TITLE_SIZE = toPixel(clamp(moderateScale(17.5, 0.4), 16, 19));
export const BACK_BUTTON_SIZE = toPixel(clamp(scale(37), 36, 38));
export const BACK_ICON_SIZE = toPixel(clamp(moderateScale(19, 0.3), 18, 20));
export const CTA_HEIGHT = toPixel(clamp(verticalScale(48), 46, 50));
export const CTA_FONT_SIZE = toPixel(clamp(moderateScale(14.5, 0.3), 14, 15));
export const BACK_BUTTON_HIT_SLOP = { top: 14, bottom: 14, left: 14, right: 14 } as const;

const androidStatusBarHeight = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;

export const SAFE_INSET_TOP = Math.max(initialWindowMetrics?.insets.top ?? 0, androidStatusBarHeight);
export const SAFE_INSET_BOTTOM = initialWindowMetrics?.insets.bottom ?? 0;

export const KEYBOARD_FOOTER_OFFSET = Platform.OS === "android" ? -SAFE_INSET_BOTTOM : 0;

export const safeTopSpace = (value: number, extra: number = 8) => Math.max(value, SAFE_INSET_TOP + extra);

export const safeBottomSpace = (value: number, extra: number = 12) => Math.max(value, SAFE_INSET_BOTTOM + extra);

export const compactValue = <T>(regular: T, compact: T) => (isSmallDevice ? compact : regular);

export function getSafeTopPadding(insetsTop: number, extra: number = 10): number {
  const androidStatusBar = Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0;
  return Math.max(insetsTop, androidStatusBar) + extra;
}

export function getSafeBottomPadding(insetsBottom: number, extra: number = 28): number {
  return Math.max(insetsBottom, 20) + extra;
}

export function useResponsive() {
  const dims = useWindowDimensions();

  return useMemo(() => {
    const shortDim = Math.min(dims.width, dims.height);
    const longDim = Math.max(dims.width, dims.height);
    const wRatio = clamp(shortDim / guidelineBaseWidth, 0.85, 1.12);
    const hRatio = clamp(longDim / guidelineBaseHeight, 0.8, 1.12);

    const rs = (size: number) => toPixel(size * wRatio);
    const vs = (size: number) => toPixel(size * hRatio);
    const ms = (size: number, factor: number = 0.5) => toPixel(size + (size * wRatio - size) * factor);
    const fs = (size: number, min: number = size * 0.88, max: number = size * 1.08) =>
      toPixel(clamp(ms(size, 0.35), min, max));

    return {
      width: dims.width,
      height: dims.height,
      shortDimension: shortDim,
      longDimension: longDim,
      isCompact: shortDim <= 360,
      isLarge: shortDim >= 414,
      isTablet: shortDim >= 600,
      contentMaxWidth: shortDim >= 600 ? 640 : dims.width,
      rs,
      vs,
      ms,
      fs,
    };
  }, [dims.width, dims.height]);
}
