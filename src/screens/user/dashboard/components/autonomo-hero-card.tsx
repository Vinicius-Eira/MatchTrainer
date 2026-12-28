import React from "react";
import { ScrollView, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { Chip } from "../../../../components/ui/chip";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { tokens } from "../../../../theme/tokens";

export interface RotinaHoje {
  id: string;
  nome: string;
  nomeSemana: string;
  qtdExercicios: number;
}

interface AutonomoHeroProps {
  rotinas: RotinaHoje[];
  selecionadaId: string | null;
  sugeridaId: string | null;
  duracaoMediaMin: number | null;
  rotinaEmAberto: string | null;
  onSelecionar: (id: string) => void;
  onComecar: (id: string) => void;
  onNovoTreino: () => void;
}

export function AutonomoHeroCard({
  rotinas,
  selecionadaId,
  sugeridaId,
  duracaoMediaMin,
  rotinaEmAberto,
  onSelecionar,
  onComecar,
  onNovoTreino,
}: AutonomoHeroProps) {
  const selecionada = rotinas.find((r) => r.id === selecionadaId) || rotinas[0] || null;

  if (!selecionada) {
    return (
      <SurfaceCard accent="primary" level={2}>
        <View style={{ alignItems: "center", gap: tokens.spacing.sm, paddingVertical: tokens.spacing.sm }}>
          <MaterialCommunityIcons name="dumbbell" size={30} color={tokens.brand.primary} />
          <Text variant="h3" tone="primary" style={{ textAlign: "center" }}>
            Monte sua primeira rotina
          </Text>
          <Text variant="body" tone="secondary" style={{ textAlign: "center" }}>
            Leva 2 minutos. Depois é só abrir o app e começar com 1 toque.
          </Text>
          <Botao
            title="Criar rotina"
            variant="solid"
            size="lg"
            fullWidth
            onPress={onNovoTreino}
            iconLeft={<Ionicons name="add" size={18} color={tokens.brand.onPrimary} />}
            style={{ marginTop: tokens.spacing.sm }}
          />
        </View>
      </SurfaceCard>
    );
  }

  const duracao = duracaoMediaMin ?? Math.max(30, selecionada.qtdExercicios * 8);
  const meta = [
    selecionada.nomeSemana,
    `${selecionada.qtdExercicios} ${selecionada.qtdExercicios === 1 ? "exercício" : "exercícios"}`,
    `~${duracao} min${duracaoMediaMin ? " (sua média)" : ""}`,
  ].join(" · ");
  const emAberto = rotinaEmAberto === selecionada.id;

  return (
    <SurfaceCard accent="primary" level={2}>
      <Text variant="kicker" tone="accent" numberOfLines={1}>
        {selecionada.id === sugeridaId ? "Próximo do seu rodízio" : "Treino escolhido"}
      </Text>
      <Text variant="h2" tone="primary" numberOfLines={2} style={{ marginTop: 4 }}>
        {selecionada.nome}
      </Text>
      <Text variant="caption" tone="secondary" numberOfLines={2} style={{ marginTop: 2 }}>
        {meta}
      </Text>

      {rotinas.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: tokens.spacing.sm, paddingVertical: 2 }}
          style={{ marginTop: tokens.spacing.md, marginHorizontal: -2 }}
        >
          {rotinas.map((rotina) => (
            <Chip
              key={rotina.id}
              label={rotina.nome}
              size="sm"
              selected={rotina.id === selecionada.id}
              onPress={() => onSelecionar(rotina.id)}
              icon={rotina.id === sugeridaId ? "flame" : undefined}
            />
          ))}
        </ScrollView>
      ) : null}

      <Botao
        title={emAberto ? "Continuar treino" : "Começar"}
        variant="solid"
        size="lg"
        fullWidth
        onPress={() => onComecar(selecionada.id)}
        iconRight={<Ionicons name={emAberto ? "play-forward" : "play"} size={18} color={tokens.brand.onPrimary} />}
        style={{ marginTop: tokens.spacing.md }}
      />
    </SurfaceCard>
  );
}
