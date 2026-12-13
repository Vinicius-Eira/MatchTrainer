import React from "react";
import { StyleSheet, TouchableOpacity, TouchableOpacityProps } from "react-native";
import { Text } from "./ui/text";
import { theme } from "../theme/theme";
import { clamp, MAX_FONT_SCALE, moderateScale, scale, verticalScale } from "../utils/responsive";

interface BotaoPrincipalProps extends TouchableOpacityProps {
  titulo: string;
  onPress: () => void;
  secundario?: boolean;
  disabled?: boolean;
}

export default function BotaoPrincipal({
  titulo,
  onPress,
  secundario = false,
  disabled = false,
  ...rest
}: BotaoPrincipalProps) {
  return (
    <TouchableOpacity
      style={[
        styles.botao,
        secundario ? styles.botaoSecundario : styles.botaoPrimario,
        disabled && styles.botaoDesabilitado,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled}
      {...rest}
    >
      <Text
        style={[
          styles.texto,
          secundario ? styles.textoSecundario : styles.textoPrimario,
          disabled && styles.textoDesabilitado,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
      >
        {titulo}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  botao: {
    minHeight: clamp(verticalScale(46), 44, 48),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(16),
    borderRadius: moderateScale(12),
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: "100%",
    overflow: "hidden",
    marginBottom: verticalScale(15),
  },
  botaoPrimario: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  },
  botaoSecundario: {
    backgroundColor: "transparent",
    borderWidth: 1.2,
    borderColor: theme.colors.borderLight,
  },
  botaoDesabilitado: {
    opacity: 0.6,
  },
  texto: {
    flexShrink: 1,
    fontFamily: theme.fonts.title,
    fontSize: clamp(moderateScale(17, 0.35), 15, 18),
    letterSpacing: 0.8,
    textAlign: "center",
  },
  textoPrimario: {
    color: theme.colors.primary,
  },
  textoSecundario: {
    color: theme.colors.textBody,
  },
  textoDesabilitado: {},
});