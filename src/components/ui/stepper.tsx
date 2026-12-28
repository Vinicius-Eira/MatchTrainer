import React, { useEffect, useRef } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePlanAccent } from "../../theme/plan-accent";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { Text } from "./text";

export interface StepperProps {
  value: number;
  onChange: (nextValue: number) => void;
  step?: number;
  min?: number;
  max?: number;
  precision?: number;
  unit?: string;
  label?: string;
  disabled?: boolean;
  criticalTouch?: boolean;
  formatValue?: (value: number) => string;
  style?: StyleProp<ViewStyle>;
}

function roundToPrecision(num: number, precision: number): number {
  const factor = Math.pow(10, precision);
  return Math.round(num * factor) / factor;
}

function inferPrecision(step: number): number {
  const text = String(step);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max,
  precision,
  unit,
  label,
  disabled = false,
  criticalTouch = true,
  formatValue,
  style,
}: StepperProps) {
  const planAccent = usePlanAccent();
  const brand = planAccent.isCustomAlunoAccent ? planAccent : null;
  const plusBg = brand?.soft ?? tokens.brand.primarySoft;
  const plusBorder = brand?.border ?? tokens.brand.primaryBorder;
  const plusPressedBg = brand?.pressed ?? tokens.brand.primaryPressed;
  const plusIconColor = brand?.primary ?? tokens.brand.primary;

  const resolvedPrecision = precision ?? inferPrecision(step);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const delayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const stopRepeating = () => {
    if (delayRef.current) {
      clearTimeout(delayRef.current);
      delayRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => stopRepeating, []);

  const applyDelta = (direction: -1 | 1) => {
    if (disabled) return false;
    const raw = roundToPrecision(valueRef.current + direction * step, resolvedPrecision);
    const boundedMin = Math.max(min, raw);
    const next = max !== undefined ? Math.min(max, boundedMin) : boundedMin;
    if (next === valueRef.current) {
      tatil.aviso();
      return false;
    }
    valueRef.current = next;
    tatil.selecao();
    onChangeRef.current(next);
    return true;
  };

  const handlePressIn = (direction: -1 | 1) => {
    if (disabled) return;
    stopRepeating();
    const changed = applyDelta(direction);
    if (!changed) return;
    delayRef.current = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        const ok = applyDelta(direction);
        if (!ok) stopRepeating();
      }, 95);
    }, 380);
  };

  const atMin = value <= min;
  const atMax = max !== undefined && value >= max;
  const buttonSize = criticalTouch ? tokens.touchTarget.critical : tokens.touchTarget.min;

  const formatted = formatValue
    ? formatValue(value)
    : resolvedPrecision > 0
      ? value.toFixed(resolvedPrecision).replace(".", ",")
      : String(value);

  return (
    <View style={[styles.wrapper, disabled && styles.disabled, style]}>
      {label ? (
        <Text variant="kicker" tone="secondary" style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      ) : null}

      <View style={styles.controlRow}>
        <Pressable
          onPressIn={() => handlePressIn(-1)}
          onPressOut={stopRepeating}
          disabled={disabled || atMin}
          accessibilityRole="button"
          accessibilityLabel={label ? `Diminuir ${label}` : "Diminuir"}
          style={({ pressed }) => [
            styles.btn,
            { width: buttonSize, height: buttonSize },
            (disabled || atMin) && styles.btnDisabled,
            pressed && !disabled && !atMin && styles.btnPressed,
          ]}
        >
          <Ionicons
            name="remove"
            size={20}
            color={disabled || atMin ? tokens.text.disabled : tokens.text.primary}
          />
        </Pressable>

        <View style={styles.valueBox}>
          <Text
            variant="metric"
            tabular
            tone="primary"
            style={styles.valueText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            maxFontSizeMultiplier={tokens.fontScaleLimits.table}
          >
            {formatted}
            {unit ? (
              <Text variant="caption" tone="secondary" style={styles.unitText}>
                {` ${unit}`}
              </Text>
            ) : null}
          </Text>
        </View>

        <Pressable
          onPressIn={() => handlePressIn(1)}
          onPressOut={stopRepeating}
          disabled={disabled || atMax}
          accessibilityRole="button"
          accessibilityLabel={label ? `Aumentar ${label}` : "Aumentar"}
          style={({ pressed }) => [
            styles.btn,
            styles.btnPlus,
            {
              width: buttonSize,
              height: buttonSize,
              backgroundColor: plusBg,
              borderColor: plusBorder,
            },
            (disabled || atMax) && styles.btnDisabled,
            pressed && !disabled && !atMax && [styles.btnPlusPressed, { backgroundColor: plusPressedBg }],
          ]}
        >
          <Ionicons
            name="add"
            size={20}
            color={disabled || atMax ? tokens.text.disabled : plusIconColor}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    marginBottom: 6,
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    borderRadius: tokens.radius.lg,
    padding: 4,
    gap: 8,
  },
  btn: {
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.surfaces.surface3,
    borderWidth: 1,
    borderColor: tokens.borders.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPlus: {
    backgroundColor: tokens.brand.primarySoft,
    borderColor: tokens.brand.primaryBorder,
  },
  btnPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    transform: [{ scale: 0.94 }],
  },
  btnPlusPressed: {
    backgroundColor: tokens.brand.primaryPressed,
    transform: [{ scale: 0.94 }],
  },
  btnDisabled: {
    opacity: 0.4,
  },
  valueBox: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  valueText: {
    fontSize: 19,
    lineHeight: 24,
    textAlign: "center",
  },
  unitText: {
    fontSize: 12,
  },
});
