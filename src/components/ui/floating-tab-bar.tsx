import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEntitlements } from "../../contexts/entitlements-context";
import { usePlanAccent } from "../../theme/plan-accent";
import { iosShadow } from "../../theme/shadows";
import { theme } from "../../theme/theme";

const FALLBACK_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  AutonomoInicio: "home",
  AutonomoTreinos: "barbell",
  AutonomoEvolucao: "trending-up",
  AutonomoPerfil: "person",
};

const FALLBACK_LABELS: Record<string, string> = {
  AutonomoInicio: "Início",
  AutonomoTreinos: "Treinos",
  AutonomoEvolucao: "Evolução",
  AutonomoPerfil: "Perfil",
};

export const FLOATING_TAB_BAR_PADDING = 116;

type FloatingTabBarProps = BottomTabBarProps & {
  usePlanAccentColor?: boolean;
};

export function FloatingTabBar({
  state,
  descriptors,
  navigation,
  usePlanAccentColor,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const { role } = useEntitlements();
  const isAlunoRoute = state.routes.some((route) => route.name.startsWith("Autonomo"));
  const shouldUsePlanAccent = usePlanAccentColor ?? (!isAlunoRoute && role === "personal");
  const accent = usePlanAccent(shouldUsePlanAccent ? undefined : "free");
  const bottomOffset = Math.max(insets.bottom, 12) + 8;

  return (
    <View style={[styles.container, { bottom: bottomOffset }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;

        const labelFallback =
          options.tabBarAccessibilityLabel ??
          (typeof options.tabBarLabel === "string" ? options.tabBarLabel : undefined) ??
          options.title ??
          FALLBACK_LABELS[route.name] ??
          route.name;

        const onPress = () => {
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

        const iconColor = isFocused ? accent.primary : "#71717A";
        const iconSize = 23;
        const fallbackIcon = FALLBACK_ICONS[route.name] || "ellipse-outline";

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={labelFallback}
            testID={options.tabBarButtonTestID}
            hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
            android_ripple={{ color: "rgba(255, 255, 255, 0.08)", borderless: true, radius: 24 }}
            style={({ pressed }) => [styles.tabItem, pressed && styles.tabItemPressed]}
          >
            <View
              style={[
                styles.iconWrap,
                isFocused && styles.iconWrapActive,
                isFocused && {
                  backgroundColor: accent.soft,
                  borderColor: accent.border,
                  ...iosShadow({ color: accent.primary, opacity: 0.55, radius: 10 }),
                },
              ]}
            >
              {typeof options.tabBarIcon === "function" ? (
                options.tabBarIcon({ focused: isFocused, color: iconColor, size: iconSize })
              ) : (
                <Ionicons name={fallbackIcon} size={iconSize} color={iconColor} />
              )}
            </View>
            <View
              style={[
                styles.activeDot,
                isFocused && styles.activeDotVisible,
                isFocused && {
                  backgroundColor: accent.primary,
                  ...iosShadow({ color: accent.primary, opacity: 0.8, radius: 4 }),
                },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 24,
    right: 24,
    height: 62,
    borderRadius: 30,
    backgroundColor: "rgba(16, 16, 20, 0.88)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 12,
    ...iosShadow({ color: "#000000", opacity: 0.45, radius: 20, offsetY: 10 }),
  },
  tabItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  tabItemPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.94 }],
  },
  iconWrap: {
    width: 46,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "transparent",
  },
  iconWrapActive: {
    backgroundColor: "rgba(255, 107, 0, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.42)",
    ...iosShadow({ color: theme.colors.primary, opacity: 0.55, radius: 10 }),
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 3,
    backgroundColor: "transparent",
  },
  activeDotVisible: {
    backgroundColor: theme.colors.primary,
    ...iosShadow({ color: theme.colors.primary, opacity: 0.8, radius: 4 }),
  },
});
