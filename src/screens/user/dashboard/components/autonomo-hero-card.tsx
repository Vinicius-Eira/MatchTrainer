import React from "react";
import { View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Botao } from "../../../../components/ui/botao";
import { Text } from "../../../../components/ui/text";
import { styles } from "../styles";

interface AutonomoHeroProps {
  treinoHoje: any;
  onIniciarTreino: (treinoId: string) => void;
  onNovoTreino: () => void;
}

export function AutonomoHeroCard({ treinoHoje, onIniciarTreino, onNovoTreino }: AutonomoHeroProps) {
  if (!treinoHoje) {
    return (
      <View style={styles.premiumEmptyWorkout}>
        <View style={styles.emptyWorkoutIconBg}>
          <MaterialCommunityIcons name="dumbbell" size={30} color="#FF6B00" />
        </View>
        <Text style={styles.emptyWorkoutTitle}>Monte sua primeira ficha</Text>
        <Text style={[styles.emptyWorkoutDesc, { marginBottom: 18 }]}>
          Crie seu treino manualmente ou use o Copiloto IA e importação de PDF/foto dentro do criador unificado.
        </Text>
        <Botao
          title="+ Novo Treino"
          variant="primary"
          onPress={onNovoTreino}
          iconLeft={<Ionicons name="add-circle-outline" size={18} color="#FF6B00" />}
        />
      </View>
    );
  }

  return (
    <View style={styles.premiumWorkoutCard}>
      <LinearGradient colors={["#1A0B02", "#0A0A0C"]} style={styles.absoluteFill} />
      <View style={styles.premiumWorkoutBadge}>
        <Ionicons name="flame" size={12} color="#FF6B00" />
        <Text style={styles.premiumWorkoutBadgeText} numberOfLines={1}>
          {treinoHoje.nome_semana ? `${treinoHoje.nome_semana.toUpperCase()} • PRÓXIMO` : "PRÓXIMO TREINO"}
        </Text>
      </View>
      <Text style={styles.premiumWorkoutTitle} numberOfLines={2}>
        {treinoHoje.nome}
      </Text>
      <Text style={styles.premiumWorkoutObjective} numberOfLines={1}>
        {treinoHoje.nome_programa} • {treinoHoje.objetivo}
      </Text>
      <View style={[styles.premiumWorkoutInfoRow, { marginTop: 12, marginBottom: 18 }]}>
        <View style={styles.premiumWorkoutInfoItem}>
          <MaterialCommunityIcons name="dumbbell" size={16} color="#888" />
          <Text style={styles.premiumWorkoutInfoText}>{treinoHoje.qtd_exercicios} exercícios</Text>
        </View>
        <View style={styles.premiumWorkoutInfoDot} />
        <View style={styles.premiumWorkoutInfoItem}>
          <Ionicons name="time-outline" size={16} color="#888" />
          <Text style={styles.premiumWorkoutInfoText}>~ {treinoHoje.duracao_estimada}</Text>
        </View>
      </View>
      <Botao
        title="Iniciar Treino"
        variant="primary"
        onPress={() => onIniciarTreino(treinoHoje.id)}
        iconRight={<Ionicons name="arrow-forward" size={17} color="#FF6B00" />}
      />
    </View>
  );
}
