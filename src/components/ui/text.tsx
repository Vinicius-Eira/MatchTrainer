import React, { useMemo } from "react";
import { Text as RNText, TextInput as RNTextInput } from "react-native";
import { useFontLabStore } from "../../store/use-font-lab-store";
import { type TextTone } from "../../theme/tokens";
import {
  getFontScaleLimit,
  resolveTypographyStyle,
  type FontPresetId,
  type TypographyVariant,
} from "../../theme/typography";

export type TextInputRef = React.ComponentRef<typeof RNTextInput>;

export interface TextProps extends React.ComponentPropsWithRef<typeof RNText> {
  variant?: TypographyVariant;
  tabular?: boolean;
  tone?: TextTone;
  fixedScale?: boolean;
  fontPresetOverride?: FontPresetId;
}

export interface TextInputProps extends React.ComponentPropsWithRef<typeof RNTextInput> {
  variant?: TypographyVariant;
  tabular?: boolean;
  tone?: TextTone;
  fixedScale?: boolean;
  fontPresetOverride?: FontPresetId;
}

const NUMERIC_KEYBOARDS = new Set(["numeric", "number-pad", "decimal-pad", "phone-pad"]);

export function Text({
  style,
  variant,
  tabular,
  tone,
  fixedScale = false,
  fontPresetOverride,
  maxFontSizeMultiplier,
  allowFontScaling,
  ...props
}: TextProps) {
  const storePresetId = useFontLabStore((state) => state.presetId);
  const activePreset = fontPresetOverride ?? storePresetId;

  const resolvedStyle = useMemo(
    () => resolveTypographyStyle(style, activePreset, variant, tabular, tone),
    [style, activePreset, variant, tabular, tone]
  );

  const effectiveMaxScale = maxFontSizeMultiplier ?? getFontScaleLimit(variant, fixedScale);
  const effectiveAllowScaling = fixedScale ? false : allowFontScaling;

  return (
    <RNText
      maxFontSizeMultiplier={effectiveMaxScale}
      allowFontScaling={effectiveAllowScaling}
      style={resolvedStyle}
      {...props}
    />
  );
}

export function TextInput({
  style,
  variant,
  tabular,
  tone,
  fixedScale = false,
  fontPresetOverride,
  maxFontSizeMultiplier,
  allowFontScaling,
  keyboardType,
  ...props
}: TextInputProps) {
  const storePresetId = useFontLabStore((state) => state.presetId);
  const activePreset = fontPresetOverride ?? storePresetId;
  const isNumericKeyboard = keyboardType ? NUMERIC_KEYBOARDS.has(keyboardType) : false;
  const effectiveTabular = tabular ?? (isNumericKeyboard ? true : undefined);

  const resolvedStyle = useMemo(
    () => resolveTypographyStyle(style, activePreset, variant, effectiveTabular, tone),
    [style, activePreset, variant, effectiveTabular, tone]
  );

  const effectiveMaxScale = maxFontSizeMultiplier ?? getFontScaleLimit(variant, fixedScale);
  const effectiveAllowScaling = fixedScale ? false : allowFontScaling;

  return (
    <RNTextInput
      maxFontSizeMultiplier={effectiveMaxScale}
      allowFontScaling={effectiveAllowScaling}
      keyboardType={keyboardType}
      style={resolvedStyle}
      {...props}
    />
  );
}
