import React from "react";
import { Text as RNText, TextInput as RNTextInput } from "react-native";
import { MAX_FONT_SCALE } from "../../utils/responsive";

export type TextProps = React.ComponentProps<typeof RNText>;
export type TextInputProps = React.ComponentProps<typeof RNTextInput>;

export function Text({ maxFontSizeMultiplier = MAX_FONT_SCALE, ...props }: TextProps) {
  return <RNText maxFontSizeMultiplier={maxFontSizeMultiplier} {...props} />;
}

export function TextInput({ maxFontSizeMultiplier = MAX_FONT_SCALE, ...props }: TextInputProps) {
  return <RNTextInput maxFontSizeMultiplier={maxFontSizeMultiplier} {...props} />;
}
