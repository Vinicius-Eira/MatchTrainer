import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../components/ui/text";
import { abrirDocumentoLegal } from "../../services/legal/links-legais";
import { theme } from "../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../utils/responsive";
import { LinearGradient } from "expo-linear-gradient";

interface ChoiceCardProps {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap; 
  primary: boolean;
  onPress: () => void;
}

const ChoiceCard = ({ title, description, icon, primary, onPress }: ChoiceCardProps) => {
  
  const [scaleAnim] = useState(() => new Animated.Value(1));

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.card,
          primary ? styles.cardPrimary : styles.cardSecondary,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {primary && (
          <LinearGradient
            colors={["rgba(255,107,0,0.15)", "transparent"]}
            style={[StyleSheet.absoluteFill, { borderRadius: moderateScale(24) }]}
          />
        )}
        
        <View style={[styles.iconWrapper, primary && { backgroundColor: theme.colors.primary, borderColor: "transparent" }]}>
          <Ionicons name={icon} size={28} color={primary ? "#000" : theme.colors.primary} />
        </View>

        <View style={styles.textWrapper}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardDesc}>{description}</Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={24}
          color={primary ? theme.colors.primary : theme.colors.textMuted}
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

export function ChoiceScreen({ navigation }: any) {
  return (
    <View style={styles.container}>
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <View style={styles.centralView}>
        <View style={styles.header}>
          <Text style={styles.mainTitle}>
            Sua evolução{"\n"}
            <Text style={styles.highlightTitle}>começa aqui</Text>
          </Text>

          <Text style={styles.subtitle}>Encontre. Conecte. Evolua.</Text>
        </View>

        <View style={styles.ruleOfThreeRow}>
          <View style={styles.ruleItem}>
            <View style={styles.ruleIconBg}>
              <FontAwesome5 name="fire" size={14} color={theme.colors.primary} />
            </View>
            <Text style={styles.ruleText}>Match Exato</Text>
          </View>
          <View style={styles.ruleItem}>
            <View style={styles.ruleIconBg}>
              <Ionicons name="chatbubbles" size={14} color={theme.colors.primary} />
            </View>
            <Text style={styles.ruleText}>Contato Direto</Text>
          </View>
          <View style={styles.ruleItem}>
            <View style={styles.ruleIconBg}>
              <FontAwesome5 name="dumbbell" size={12} color={theme.colors.primary} />
            </View>
            <Text style={styles.ruleText}>Alta Performance</Text>
          </View>
        </View>

        <View style={styles.cardsContainer}>
          <ChoiceCard
            title="Sou Aluno"
            description="Quero encontrar o personal ideal"
            icon="person"
            primary={true}
            onPress={() => navigation.navigate("AlunoLogin", { tipo: "cliente" })}
          />

          <ChoiceCard
            title="Sou Personal"
            description="Quero gerenciar e captar alunos"
            icon="barbell"
            primary={false}
            onPress={() => navigation.navigate("PersonalLogin", { tipo: "personal" })}
          />
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Ao continuar você aceita nossos </Text>
        <TouchableOpacity
          onPress={() => abrirDocumentoLegal("termos", navigation, "ChoiceScreen")}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          accessibilityRole="link"
        >
          <Text style={styles.footerLink}>Termos de Uso</Text>
        </TouchableOpacity>
        <Text style={styles.footerText}> e </Text>
        <TouchableOpacity
          onPress={() => abrirDocumentoLegal("privacidade", navigation, "ChoiceScreen")}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          accessibilityRole="link"
        >
          <Text style={styles.footerLink}>Privacidade</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingHorizontal: scale(24),
    paddingVertical: verticalScale(24),
    position: "relative",
  },

  glowTopLeft: {
    position: "absolute",
    top: verticalScale(-80),
    left: scale(-80),
    width: scale(300),
    height: scale(300),
    borderRadius: moderateScale(150),
    backgroundColor: theme.colors.primary,
    opacity: 0.15
  },
  glowBottomRight: {
    position: "absolute",
    bottom: verticalScale(-80),
    right: scale(-80),
    width: scale(350),
    height: scale(350),
    borderRadius: moderateScale(175),
    backgroundColor: theme.colors.primary,
    opacity: 0.12
  },

  centralView: {
    flex: 1,
    justifyContent: "center",
    width: "100%",
  },

  header: {
    alignItems: "center",
    marginBottom: verticalScale(28),
  },
  mainTitle: {
    fontFamily: theme.fonts.title,
    fontSize: moderateScale(46),
    color: theme.colors.text,
    letterSpacing: -0.5,
    lineHeight: moderateScale(54),
    textAlign: "center",
    fontWeight: "900",
  },
  highlightTitle: {
    color: theme.colors.primary,
  },
  subtitle: {
    fontFamily: theme.fonts.body,
    fontSize: moderateScale(14),
    fontWeight: "bold",
    color: theme.colors.textSecondary,
    marginTop: verticalScale(16),
    textTransform: "uppercase",
    letterSpacing: 3,
    textAlign: "center",
  },

  ruleOfThreeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: verticalScale(34),
    paddingHorizontal: scale(10),
  },
  ruleItem: {
    alignItems: "center",
    flex: 1,
  },
  ruleIconBg: {
    width: scale(42),
    height: scale(42),
    borderRadius: moderateScale(21),
    backgroundColor: "rgba(255, 107, 0, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(10),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.3)",
  },
  ruleText: {
    color: theme.colors.textBody,
    fontSize: moderateScale(11),
    fontWeight: "bold",
    textAlign: "center",
    textTransform: "uppercase",
  },

  cardsContainer: {
    width: "100%",
    gap: verticalScale(20),
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: scale(20),
    paddingVertical: verticalScale(24),
    borderRadius: moderateScale(24),
    overflow: "hidden",
  },
  cardPrimary: {
    backgroundColor: "#0A0A0A",
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
  },
  cardSecondary: {
    backgroundColor: "#0A0A0A",
    borderWidth: 1,
    borderColor: "#1A1A1A",
  },

  iconWrapper: {
    width: scale(56),
    height: scale(56),
    borderRadius: moderateScale(18),
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(16),
    backgroundColor: "rgba(255, 107, 0, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.2)",
  },

  textWrapper: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: theme.fonts.title,
    fontSize: moderateScale(22),
    letterSpacing: 0.5,
    color: theme.colors.text,
    fontWeight: "bold",
  },
  cardDesc: {
    fontFamily: theme.fonts.body,
    fontSize: moderateScale(13),
    marginTop: verticalScale(4),
    lineHeight: moderateScale(18),
    color: theme.colors.textSecondary,
  },

  footerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Platform.OS === "ios" ? verticalScale(20) : verticalScale(10),
  },
  footerText: {
    fontFamily: theme.fonts.body,
    fontSize: moderateScale(12),
    color: theme.colors.textMuted,
    textAlign: "center",
  },
  footerLink: {
    fontFamily: theme.fonts.body,
    fontSize: moderateScale(12),
    color: theme.colors.primary,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});