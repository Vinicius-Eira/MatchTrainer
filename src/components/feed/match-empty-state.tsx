import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "@/src/theme/theme"; 
import { styles } from "../../screens/user/feed/styles";

interface MatchEmptyStateProps {
  isAlunoConsultoria: boolean;
  distanciaMaxima: number;
  proximoRaio: number | null;
  onExpandirRadar: () => void;
  onAjustarPreferencias: () => void;
  onTreinarSozinho?: () => void;
}

export function MatchEmptyState({
  isAlunoConsultoria,
  distanciaMaxima,
  proximoRaio,
  onExpandirRadar,
  onAjustarPreferencias,
  onTreinarSozinho,
}: MatchEmptyStateProps) {
  const podeExpandirRadar = !isAlunoConsultoria && proximoRaio !== null;

  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIconGlow}>
        <MaterialCommunityIcons name="radar" size={40} color={theme.colors.primary} />
      </View>

      <Text style={styles.emptyTitle}>
        Não encontramos um personal compatível com suas preferências neste momento.
      </Text>
      <Text style={styles.emptyText}>
        {isAlunoConsultoria
          ? "Só exibimos profissionais com pelo menos 70% de compatibilidade real com seu perfil. Você pode ajustar suas preferências ou treinar por conta própria enquanto buscamos novas opções."
          : `No raio atual de ${distanciaMaxima} km, nenhum treinador ativo atingiu pelo menos 70% de compatibilidade real com seus requisitos.`}
      </Text>

      <View style={styles.emptyActions}>
        {podeExpandirRadar ? (
          <TouchableOpacity style={styles.btnEmptyPrimary} onPress={onExpandirRadar} activeOpacity={0.85}>
            <MaterialCommunityIcons name="map-marker-radius" size={18} color={theme.colors.primary} />
            <Text style={styles.btnActionTextNeon}>
              Aumentar raio para {proximoRaio} km e tentar novamente
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.btnEmptyPrimary} onPress={onAjustarPreferencias} activeOpacity={0.85}>
            <Ionicons name="options-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.btnActionTextNeon}>Ajustar preferências e tentar novamente</Text>
          </TouchableOpacity>
        )}

        {onTreinarSozinho ? (
          <TouchableOpacity style={styles.btnEmptySecondary} onPress={onTreinarSozinho} activeOpacity={0.85}>
            <MaterialCommunityIcons name="arm-flex" size={17} color="#00E676" />
            <Text style={[styles.btnEmptySecondaryText, { color: "#00E676" }]}>
              Continuar por conta própria enquanto buscamos
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}