import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text, TextInput } from "../../../../../../components/ui/text";
import { moderateScale, scale, verticalScale } from "../../../../../../utils/responsive";
import {
  DICA_MAX_CARACTERES,
  DICA_PADRAO,
  ModalidadeAvaliacao,
  MODALIDADES_AVALIACAO,
  TipoCard,
} from "./conteudo-cards";
import { styles } from "./styles";

interface ControlesExtrasProps {
  tipo: TipoCard;
  dica: string;
  onChangeDica: (texto: string) => void;
  modalidadeAvaliacao: ModalidadeAvaliacao;
  onChangeModalidade: (modalidade: ModalidadeAvaliacao) => void;
}

export function ControlesExtras({
  tipo,
  dica,
  onChangeDica,
  modalidadeAvaliacao,
  onChangeModalidade,
}: ControlesExtrasProps) {
  const [focado, setFocado] = useState(false);

  if (tipo === "dica") {
    return (
      <View style={styles.controles}>
        <View style={x.dicaHeader}>
          <Text style={styles.controleTexto} numberOfLines={1}>
            Sua dica prática
          </Text>
          <TouchableOpacity
            onPress={() => onChangeDica(DICA_PADRAO)}
            hitSlop={8}
            activeOpacity={0.75}
            style={x.restaurar}
            accessibilityLabel="Restaurar dica padrão"
          >
            <Ionicons name="refresh" size={14} color="#FF6B00" />
            <Text style={x.restaurarTexto}>Restaurar padrão</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          value={dica}
          onChangeText={(texto) => onChangeDica(texto.slice(0, DICA_MAX_CARACTERES))}
          maxLength={DICA_MAX_CARACTERES}
          multiline
          placeholder="Escreva uma dica curta para seus seguidores"
          placeholderTextColor="#52525B"
          keyboardAppearance="dark"
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          style={[x.input, focado && x.inputFocado]}
        />
        <Text style={x.contador}>
          {dica.length}/{DICA_MAX_CARACTERES}
        </Text>
      </View>
    );
  }

  if (tipo === "avaliacao") {
    return (
      <View style={styles.controles}>
        <Text style={styles.controleTexto} numberOfLines={1}>
          Formato da avaliação
        </Text>
        <View style={x.segmento}>
          {MODALIDADES_AVALIACAO.map((item) => {
            const ativo = item.id === modalidadeAvaliacao;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.templatePill, ativo && styles.templatePillActive]}
                onPress={() => onChangeModalidade(item.id)}
                activeOpacity={0.8}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.templatePillText, ativo && styles.templatePillTextActive]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  return null;
}

const x = StyleSheet.create({
  dicaHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: scale(8) },
  restaurar: { flexDirection: "row", alignItems: "center", gap: scale(4), flexShrink: 0 },
  restaurarTexto: { color: "#FF6B00", fontSize: moderateScale(12), fontWeight: "800" },
  input: {
    minHeight: verticalScale(64),
    maxHeight: verticalScale(96),
    borderRadius: moderateScale(12),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "#12121A",
    color: "#FFFFFF",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(18),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(10),
    textAlignVertical: "top",
  },
  inputFocado: {
    borderColor: "#FF6B00",
    backgroundColor: "#15151F",
  },
  contador: { color: "#52525B", fontSize: moderateScale(11), textAlign: "right" },
  segmento: { flexDirection: "row", gap: scale(8), marginTop: verticalScale(6) },
});
