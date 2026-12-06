import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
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

        const iconColor = isFocused ? theme.colors.primary : "#71717A";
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
            style={({ pressed }) => [styles.tabItem, pressed && styles.tabItemPressed]}
          >
            <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
              {typeof options.tabBarIcon === "function" ? (
                options.tabBarIcon({ focused: isFocused, color: iconColor, size: iconSize })
              ) : (
                <Ionicons name={fallbackIcon} size={iconSize} color={iconColor} />
              )}
            </View>
            <View style={[styles.activeDot, isFocused && styles.activeDotVisible]} />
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
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: Platform.OS === "ios" ? 0.45 : 0.35,
    shadowRadius: 20,
    elevation: 12,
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
    width: 44,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapActive: {
    backgroundColor: "rgba(255, 107, 0, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.42)",
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: Platform.OS === "ios" ? 0.55 : 0.3,
    shadowRadius: 10,
    elevation: 4,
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
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
});
