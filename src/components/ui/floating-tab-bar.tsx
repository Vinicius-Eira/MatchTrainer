import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useEntitlements } from "../../contexts/entitlements-context";
import { useTabBarStore } from "../../store/use-tab-bar-store";
import { usePlanAccent } from "../../theme/plan-accent";
import { iosShadow } from "../../theme/shadows";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { useResponsive, useTabBarClearance } from "../../utils/responsive";
import { Text } from "./text";

const FALLBACK_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  AutonomoInicio: "flame",
  AutonomoTreinos: "barbell",
  AutonomoEvolucao: "trending-up",
  AutonomoPerfil: "person",
  "Início": "home",
  "Meu Perfil": "person",
};

const FALLBACK_LABELS: Record<string, string> = {
  AutonomoInicio: "Hoje",
  AutonomoTreinos: "Rotinas",
  AutonomoEvolucao: "Evolução",
  AutonomoPerfil: "Perfil",
  "Início": "Início",
  "Meu Perfil": "Perfil",
};

const PILL_INNER_PADDING = 6;
const INDICATOR_INSET = 2;

export const FLOATING_TAB_BAR_PADDING = 116;

export { useTabBarClearance };

export type FloatingTabBarProps = BottomTabBarProps & {
  usePlanAccentColor?: boolean;
  accessory?: React.ReactNode;
  showLabels?: boolean;
};

export function FloatingTabBar({
  state,
  descriptors,
  navigation,
  usePlanAccentColor,
  accessory,
  showLabels = true,
}: FloatingTabBarProps) {
  const { isCompact, isTablet, insets } = useResponsive();
  const { role } = useEntitlements();
  const setAccessoryHeight = useTabBarStore((store) => store.setAccessoryHeight);

  const isAlunoRoute = state.routes.some(
    (route) =>
      route.name.startsWith("Autonomo") ||
      route.name === "Início" ||
      route.name === "Meu Perfil"
  );
  const shouldUsePlanAccent = usePlanAccentColor ?? (!isAlunoRoute && role === "personal");
  const accent = usePlanAccent(shouldUsePlanAccent ? undefined : "free");

  const routeCount = Math.max(1, state.routes.length);
  const barHeight = isCompact ? 58 : 64;
  const bottomOffset = Math.max(insets.bottom, 12) + 10;

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const rowWidthRef = useRef(0);
  const hasMeasuredRef = useRef(false);

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);
  const indicatorOpacity = useSharedValue(0);
  const keyboardShift = useSharedValue(0);
  const keyboardAlpha = useSharedValue(1);

  useEffect(() => {
    if (!accessory) {
      setAccessoryHeight(0);
    }
    return () => {
      setAccessoryHeight(0);
    };
  }, [accessory, setAccessoryHeight]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
      keyboardShift.value = withTiming(150, { duration: 180 });
      keyboardAlpha.value = withTiming(0, { duration: 140 });
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
      keyboardShift.value = withSpring(0, { damping: 20, stiffness: 220 });
      keyboardAlpha.value = withTiming(1, { duration: 180 });
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardShift, keyboardAlpha]);

  useEffect(() => {
    const innerWidth = rowWidthRef.current - PILL_INNER_PADDING * 2;
    if (innerWidth <= 0) return;
    const tabWidth = innerWidth / routeCount;
    const targetX = state.index * tabWidth;
    indicatorW.value = Math.max(0, tabWidth - INDICATOR_INSET * 2);
    if (!hasMeasuredRef.current) {
      hasMeasuredRef.current = true;
      indicatorX.value = targetX;
      indicatorOpacity.value = 1;
      return;
    }
    indicatorX.value = withSpring(targetX, {
      damping: 19,
      stiffness: 230,
      mass: 0.85,
    });
  }, [state.index, routeCount, indicatorX, indicatorW, indicatorOpacity]);

  const handleRowLayout = (event: LayoutChangeEvent) => {
    const measuredWidth = event.nativeEvent.layout.width;
    if (measuredWidth <= 0) return;
    rowWidthRef.current = measuredWidth;
    const innerWidth = measuredWidth - PILL_INNER_PADDING * 2;
    if (innerWidth <= 0) return;
    const tabWidth = innerWidth / routeCount;
    indicatorW.value = Math.max(0, tabWidth - INDICATOR_INSET * 2);
    indicatorX.value = state.index * tabWidth;
    indicatorOpacity.value = 1;
    hasMeasuredRef.current = true;
  };

  const handleAccessoryLayout = (event: LayoutChangeEvent) => {
    setAccessoryHeight(event.nativeEvent.layout.height);
  };

  const wrapperAnimatedStyle = useAnimatedStyle(() => {
    "worklet";
    return {
      opacity: keyboardAlpha.value,
      transform: [{ translateY: keyboardShift.value }],
    };
  });

  const indicatorAnimatedStyle = useAnimatedStyle(() => {
    "worklet";
    return {
      width: indicatorW.value,
      opacity: indicatorOpacity.value,
      transform: [{ translateX: indicatorX.value }],
    };
  });

  return (
    <Animated.View
      pointerEvents={keyboardVisible ? "none" : "box-none"}
      style={[
        styles.outerAnchor,
        {
          bottom: bottomOffset,
          paddingHorizontal: isCompact ? 14 : 20,
        },
        wrapperAnimatedStyle,
      ]}
    >
      <View style={[styles.columnWrap, isTablet && styles.columnWrapTablet]}>
        {accessory ? (
          <View style={styles.accessorySlot} onLayout={handleAccessoryLayout}>
            {accessory}
          </View>
        ) : null}

        <View
          style={[styles.pillShell, { height: barHeight }]}
          accessibilityRole="tablist"
        >
          {Platform.OS === "ios" ? (
            <BlurView intensity={46} tint="dark" style={StyleSheet.absoluteFill} />
          ) : null}
          <View
            style={[
              StyleSheet.absoluteFill,
              Platform.OS === "ios" ? styles.glassOverlayIos : styles.glassOverlayAndroid,
            ]}
          />
          <View style={styles.topHighlight} pointerEvents="none" />

          <View style={styles.tabsRow} onLayout={handleRowLayout}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingIndicator,
                {
                  top: PILL_INNER_PADDING,
                  bottom: PILL_INNER_PADDING,
                  left: PILL_INNER_PADDING + INDICATOR_INSET,
                  backgroundColor: accent.soft,
                  borderColor: accent.border,
                },
                indicatorAnimatedStyle,
              ]}
            />

            {state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const isFocused = state.index === index;

              const labelText =
                (typeof options.tabBarLabel === "string" ? options.tabBarLabel : undefined) ??
                options.title ??
                FALLBACK_LABELS[route.name] ??
                route.name;

              const accessibilityLabel = options.tabBarAccessibilityLabel ?? labelText;

              const onPress = () => {
                tatil.selecao();
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name, route.params);
                }
              };

              const onLongPress = () => {
                navigation.emit({
                  type: "tabLongPress",
                  target: route.key,
                });
              };

              const iconColor = isFocused ? accent.primary : "#8E8E9A";
              const iconSize = isCompact ? 20 : 21;
              const fallbackIcon = FALLBACK_ICONS[route.name] || "ellipse-outline";

              return (
                <Pressable
                  key={route.key}
                  onPress={onPress}
                  onLongPress={onLongPress}
                  accessibilityRole="tab"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  accessibilityLabel={accessibilityLabel}
                  testID={options.tabBarButtonTestID}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  style={({ pressed }) => [
                    styles.tabItem,
                    pressed && styles.tabItemPressed,
                  ]}
                >
                  <View style={styles.tabContent}>
                    {typeof options.tabBarIcon === "function" ? (
                      options.tabBarIcon({
                        focused: isFocused,
                        color: iconColor,
                        size: iconSize,
                      })
                    ) : (
                      <Ionicons name={fallbackIcon} size={iconSize} color={iconColor} />
                    )}
                    {showLabels ? (
                      <Text
                        variant="label"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        maxFontSizeMultiplier={tokens.fontScaleLimits.tabBar}
                        style={[
                          styles.tabLabel,
                          isCompact && styles.tabLabelCompact,
                          { color: iconColor },
                        ]}
                      >
                        {labelText}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerAnchor: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 50,
  },
  columnWrap: {
    width: "100%",
    alignItems: "center",
  },
  columnWrapTablet: {
    maxWidth: 420,
  },
  accessorySlot: {
    width: "100%",
    marginBottom: 10,
  },
  pillShell: {
    width: "100%",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.11)",
    overflow: "hidden",
    ...iosShadow({ color: "#000000", opacity: 0.48, radius: 22, offsetY: 10 }),
  },
  glassOverlayIos: {
    backgroundColor: "rgba(14, 14, 18, 0.72)",
  },
  glassOverlayAndroid: {
    backgroundColor: "rgba(14, 14, 18, 0.94)",
  },
  topHighlight: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.10)",
  },
  tabsRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: PILL_INNER_PADDING,
  },
  slidingIndicator: {
    position: "absolute",
    borderRadius: 24,
    borderWidth: 1,
  },
  tabItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  tabItemPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.95 }],
  },
  tabContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    maxWidth: "100%",
  },
  tabLabel: {
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0.1,
    textAlign: "center",
  },
  tabLabelCompact: {
    fontSize: 9.5,
    lineHeight: 12,
  },
});
