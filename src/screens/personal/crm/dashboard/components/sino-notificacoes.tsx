import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../../../../components/ui/text";
import { useTotalNotificacoesNaoLidas } from "../../../../../store/use-notificacoes-personal-store";
import { theme } from "../../../../../theme/theme";
import { moderateScale, scale } from "../../../../../utils/responsive";

interface SinoNotificacoesProps {
  onPress: () => void;
}

export function SinoNotificacoes({ onPress }: SinoNotificacoesProps) {
  const naoLidas = useTotalNotificacoesNaoLidas();
  const temNaoLidas = naoLidas > 0;

  return (
    <TouchableOpacity
      style={[styles.botao, temNaoLidas && styles.botaoAtivo]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={temNaoLidas ? `Notificações, ${naoLidas} não lidas` : "Notificações"}
    >
      <Ionicons
        name={temNaoLidas ? "notifications" : "notifications-outline"}
        size={moderateScale(20)}
        color={temNaoLidas ? theme.colors.primary : "#A1A1AA"}
      />
      {temNaoLidas ? (
        <View style={styles.badge}>
          <Text style={styles.badgeTexto} numberOfLines={1}>
            {naoLidas > 9 ? "9+" : naoLidas}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  botao: {
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(13),
    backgroundColor: "#14141D",
    borderWidth: 1,
    borderColor: "#262635",
    justifyContent: "center",
    alignItems: "center",
  },
  botaoAtivo: {
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderColor: theme.colors.primaryBorder,
  },
  badge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: moderateScale(18),
    height: moderateScale(18),
    paddingHorizontal: 4,
    borderRadius: moderateScale(9),
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: "#040406",
    justifyContent: "center",
    alignItems: "center",
  },
  badgeTexto: {
    color: "#000000",
    fontFamily: theme.fonts.bodyBold,
    fontSize: moderateScale(10),
    lineHeight: moderateScale(12),
  },
});
