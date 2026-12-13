import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { G, Line, Path, Rect } from "react-native-svg";
import { useEntitlements } from "../../contexts/entitlements-context";
import { usePlanAccent, type PlanAccentTier } from "../../theme/plan-accent";

const MARK_PATH =
  "M -120 80 L -120 -42 A 38 38 0 0 1 -82 -80 L 2 -80 A 38 38 0 0 1 40 -42 L 40 0";

interface BrandLogoProps {
  size?: number;
  withBackground?: boolean;
  backgroundColor?: string;
  backgroundRadius?: number;
  tierOverride?: PlanAccentTier;
  style?: StyleProp<ViewStyle>;
}

function BrandMarkHalf({ stroke, rotated = false }: { stroke: string; rotated?: boolean }) {
  return (
    <G
      rotation={rotated ? 180 : 0}
      fill="none"
      stroke={stroke}
      strokeWidth={50}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Line x1={-280} y1={-96} x2={-280} y2={96} />
      <Line x1={-200} y1={-160} x2={-200} y2={160} />
      <Path d={MARK_PATH} />
    </G>
  );
}

export function BrandLogo({
  size = 64,
  withBackground = false,
  backgroundColor = "#0B0B0D",
  backgroundRadius = 220,
  tierOverride,
  style,
}: BrandLogoProps) {
  const { role } = useEntitlements();
  const effectiveTier: PlanAccentTier | undefined =
    tierOverride ?? (role === "personal" ? undefined : "free");
  const accent = usePlanAccent(effectiveTier);
  const accentStroke = accent.isElite ? "#8B5CF6" : "#FF6B00";

  return (
    <View style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, style]}>
      <Svg width={size} height={size} viewBox="0 0 1024 1024">
        {withBackground ? (
          <Rect width={1024} height={1024} rx={backgroundRadius} fill={backgroundColor} />
        ) : null}
        <G x={512} y={512} rotation={-45}>
          <BrandMarkHalf stroke="#FFFFFF" />
          <BrandMarkHalf stroke={accentStroke} rotated />
        </G>
      </Svg>
    </View>
  );
}
