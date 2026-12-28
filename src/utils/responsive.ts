import { useMemo } from "react";
import { Dimensions, PixelRatio, Platform, StatusBar, useWindowDimensions } from "react-native";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTabBarStore } from "../store/use-tab-bar-store";
import { tokens } from "../theme/tokens";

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

export const MAX_FONT_SCALE = tokens.fontScaleLimits.heading;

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

export type Breakpoint = "compact" | "standard" | "large" | "tablet";

export interface UseResponsiveOptions {
  fixedDimensions?: {
    width: number;
    height: number;
  };
}

export function useResponsive(options?: UseResponsiveOptions) {
  const windowDims = useWindowDimensions();
  const windowInsets = useSafeAreaInsets();
  const fixedW = options?.fixedDimensions?.width;
  const fixedH = options?.fixedDimensions?.height;
  const isFixed = fixedW !== undefined && fixedH !== undefined;

  const activeWidth = isFixed ? fixedW : windowDims.width;
  const activeHeight = isFixed ? fixedH : windowDims.height;
  const insetTop = isFixed ? 0 : windowInsets.top;
  const insetBottom = isFixed ? 0 : windowInsets.bottom;
  const insetLeft = isFixed ? 0 : windowInsets.left;
  const insetRight = isFixed ? 0 : windowInsets.right;

  return useMemo(() => {
    const shortDim = Math.min(activeWidth, activeHeight);
    const longDim = Math.max(activeWidth, activeHeight);
    const wRatio = clamp(shortDim / guidelineBaseWidth, 0.85, 1.12);
    const hRatio = clamp(longDim / guidelineBaseHeight, 0.8, 1.12);

    const rs = (size: number) => toPixel(size * wRatio);
    const vs = (size: number) => toPixel(size * hRatio);
    const ms = (size: number, factor: number = 0.5) => toPixel(size + (size * wRatio - size) * factor);
    const fs = (size: number, min: number = size * 0.88, max: number = size * 1.08) =>
      toPixel(clamp(ms(size, 0.35), min, max));

    const isCompact = shortDim <= 360;
    const isLarge = shortDim >= 414;
    const isTablet = shortDim >= 600;
    const isShortScreen = activeHeight <= 700;
    const breakpoint: Breakpoint = isTablet
      ? "tablet"
      : isLarge
        ? "large"
        : isCompact
          ? "compact"
          : "standard";

    const horizontalPadding = isCompact ? 14 : isLarge ? 20 : 16;

    return {
      width: activeWidth,
      height: activeHeight,
      shortDimension: shortDim,
      longDimension: longDim,
      breakpoint,
      isCompact,
      isLarge,
      isTablet,
      isShortScreen,
      isFixedCanvas: isFixed,
      horizontalPadding,
      contentMaxWidth: isTablet ? 640 : activeWidth,
      listMaxWidth: isTablet ? 580 : activeWidth,
      modalMaxWidth: Math.min(shortDim - 32, 420),
      modalMaxHeight: Math.round(activeHeight * 0.86),
      sheetMaxHeight: Math.round(activeHeight * 0.9),
      touchTargetMin: tokens.touchTarget.min,
      touchTargetCritical: tokens.touchTarget.critical,
      insets: {
        top: insetTop,
        bottom: insetBottom,
        left: insetLeft,
        right: insetRight,
      },
      rs,
      vs,
      ms,
      fs,
    };
  }, [activeWidth, activeHeight, insetTop, insetBottom, insetLeft, insetRight, isFixed]);
}

export interface TabBarClearanceOptions {
  inTab?: boolean;
  accessoryHeight?: number;
  extraGap?: number;
}

export function useTabBarClearance(input?: boolean | TabBarClearanceOptions) {
  const { isCompact, insets } = useResponsive();
  const measuredAccessoryHeight = useTabBarStore((state) => state.accessoryHeight);

  const inTab = typeof input === "boolean" ? input : (input?.inTab ?? true);
  const overrideAccessory = typeof input === "object" ? input?.accessoryHeight : undefined;
  const extraGap = typeof input === "object" ? (input?.extraGap ?? 20) : 20;

  const accessoryHeight = inTab ? Math.max(0, overrideAccessory ?? measuredAccessoryHeight) : 0;
  const accessoryGap = accessoryHeight > 0 ? 10 : 0;
  const barHeight = isCompact ? 58 : 64;
  const bottomOffset = Math.max(insets.bottom, 12) + 10;
  const pillAndAccessoryHeight = inTab ? bottomOffset + barHeight + accessoryGap + accessoryHeight : Math.max(insets.bottom, 16);
  const contentPaddingBottom = pillAndAccessoryHeight + extraGap;

  return {
    inTab,
    barHeight,
    bottomOffset,
    accessoryHeight,
    accessoryGap,
    totalBarHeight: pillAndAccessoryHeight,
    contentPaddingBottom,
  };
}
