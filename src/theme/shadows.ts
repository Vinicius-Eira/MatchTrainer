import { Platform, type ViewStyle } from "react-native";

interface IosShadowOptions {
  color?: string;
  opacity?: number;
  radius?: number;
  offsetY?: number;
}

export function iosShadow({
  color = "#000000",
  opacity = 0.3,
  radius = 10,
  offsetY = 0,
}: IosShadowOptions = {}): ViewStyle {
  if (Platform.OS === "ios") {
    return {
      shadowColor: color,
      shadowOffset: { width: 0, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: radius,
    };
  }
  return { elevation: 0 };
}
