import React, { useMemo } from "react";
import { Text as RNText, TextInput as RNTextInput } from "react-native";
import { usePlanAccent } from "../../theme/plan-accent";
import { type TextTone } from "../../theme/tokens";
import {
  getFontScaleLimit,
  resolveTypographyStyle,
  type TypographyVariant,
} from "../../theme/typography";

export type TextInputRef = React.ComponentRef<typeof RNTextInput>;

export interface TextProps extends React.ComponentPropsWithRef<typeof RNText> {
  variant?: TypographyVariant;
  tabular?: boolean;
  tone?: TextTone;
  fixedScale?: boolean;
}

export interface TextInputProps extends React.ComponentPropsWithRef<typeof RNTextInput> {
  variant?: TypographyVariant;
  tabular?: boolean;
  tone?: TextTone;
  fixedScale?: boolean;
}

const NUMERIC_KEYBOARDS = new Set(["numeric", "number-pad", "decimal-pad", "phone-pad"]);

export function Text({
  style,
  variant,
  tabular,
  tone,
  fixedScale = false,
  maxFontSizeMultiplier,
  allowFontScaling,
  ...props
}: TextProps) {
  const planAccent = usePlanAccent();
  const dynamicAccent = tone === "accent" && planAccent.isCustomAlunoAccent ? planAccent.primary : undefined;

  const resolvedStyle = useMemo(
    () => resolveTypographyStyle(style, variant, tabular, tone, dynamicAccent),
    [style, variant, tabular, tone, dynamicAccent]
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
  maxFontSizeMultiplier,
  allowFontScaling,
  keyboardType,
  ...props
}: TextInputProps) {
  const planAccent = usePlanAccent();
  const dynamicAccent = tone === "accent" && planAccent.isCustomAlunoAccent ? planAccent.primary : undefined;
  const isNumericKeyboard = keyboardType ? NUMERIC_KEYBOARDS.has(keyboardType) : false;
  const effectiveTabular = tabular ?? (isNumericKeyboard ? true : undefined);

  const resolvedStyle = useMemo(
    () => resolveTypographyStyle(style, variant, effectiveTabular, tone, dynamicAccent),
    [style, variant, effectiveTabular, tone, dynamicAccent]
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
