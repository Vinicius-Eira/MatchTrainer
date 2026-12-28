import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { ROTULO_GRUPO } from "../../../../domain/training-engine/grupos-musculares";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { tempoRelativo, type RotinaComResumo } from "../use-rotinas";

interface RotinaCardProps {
  rotina: RotinaComResumo;
  indice: number;
  sugerida: boolean;
  emAndamento: boolean;
  onIniciar: (id: string) => void;
  onVersaoCurta: (id: string) => void;
  onEditar: (id: string) => void;
}

const LIMITE_GRUPOS = 4;

export function marcaDaRotina(nome: string, indice: number): string {
  const letra = /^treino\s+([a-z])\b/i.exec(nome.trim());
  if (letra) return letra[1].toUpperCase();
  return String(indice + 1).padStart(2, "0");
}

function Estatistica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={styles.estatistica}>
      <Text variant="caption" tone="muted" numberOfLines={1}>
        {rotulo}
      </Text>
      <Text variant="bodySemiBold" tone="primary" tabular numberOfLines={1}>
        {valor}
      </Text>
    </View>
  );
}

function RotinaCardBase({ rotina, indice, sugerida, emAndamento, onIniciar, onVersaoCurta, onEditar }: RotinaCardProps) {
  const accent = usePlanAccent();
  const destaque = sugerida || emAndamento;
  const duracao = rotina.duracaoMediaMin ? `${rotina.duracaoMediaMin} min` : `~${Math.max(10, rotina.minutosEstimados)} min`;
  const podeEncurtar = rotina.exercicios.length > 2 && rotina.minutosEstimados > 32 && !emAndamento;
  const grupos = rotina.grupos.slice(0, LIMITE_GRUPOS);
  const restantes = rotina.grupos.length - grupos.length;

  return (
    <SurfaceCard level={1} accent={destaque ? "primary" : "none"}>
      <View style={styles.topo}>
        <View style={[styles.marca, { backgroundColor: accent.soft, borderColor: accent.border }]}>
          <Text variant="h2" tabular style={{ color: accent.primary }}>
            {marcaDaRotina(rotina.nome, indice)}
          </Text>
        </View>
        <View style={styles.flex}>
          {destaque ? (
            <Text variant="kicker" tone="accent" numberOfLines={1}>
              {emAndamento ? "Em andamento" : "Combina com hoje"}
            </Text>
          ) : null}
          <Text variant="h2" tone="primary" numberOfLines={2}>
            {rotina.nome}
          </Text>
        </View>
      </View>

      {grupos.length > 0 ? (
        <View style={styles.selos}>
          {grupos.map((grupo) => (
            <View key={grupo} style={styles.selo}>
              <Text variant="caption" tone="body" numberOfLines={1}>
                {ROTULO_GRUPO[grupo]}
              </Text>
            </View>
          ))}
          {restantes > 0 ? (
            <View style={styles.selo}>
              <Text variant="caption" tone="secondary" tabular>
                +{restantes}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.estatisticas}>
        <Estatistica rotulo="Exercícios" valor={String(rotina.exercicios.length)} />
        <View style={styles.divisor} />
        <Estatistica rotulo={rotina.duracaoMediaMin ? "Média real" : "Estimativa"} valor={duracao} />
        <View style={styles.divisor} />
        <Estatistica rotulo="Última vez" valor={tempoRelativo(rotina.ultimaVezIso)} />
      </View>

      <View style={styles.acoes}>
        <Botao
          title={emAndamento ? "Continuar" : "Iniciar"}
          variant="solid"
          size="sm"
          style={styles.principal}
          iconLeft={<Ionicons name="play" size={14} color={accent.onPrimary} />}
          onPress={() => onIniciar(rotina.id)}
        />
        {podeEncurtar ? (
          <Botao
            title="30 min"
            variant="secondary"
            size="sm"
            iconLeft={<Ionicons name="timer-outline" size={14} color={tokens.text.primary} />}
            onPress={() => onVersaoCurta(rotina.id)}
            accessibilityLabel="Fazer versão de 30 minutos"
          />
        ) : null}
        <Botao
          title="Editar"
          variant="ghost"
          size="sm"
          iconLeft={<Ionicons name="create-outline" size={14} color={tokens.text.secondary} />}
          onPress={() => onEditar(rotina.id)}
        />
      </View>
    </SurfaceCard>
  );
}

export const RotinaCard = memo(RotinaCardBase);

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  marca: {
    width: 48,
    height: 48,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  selos: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: tokens.spacing.md,
  },
  selo: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.subtle,
  },
  estatisticas: {
    flexDirection: "row",
    alignItems: "stretch",
    marginTop: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.surfaces.surface2,
  },
  estatistica: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  divisor: {
    width: 1,
    marginHorizontal: tokens.spacing.sm,
    backgroundColor: tokens.borders.subtle,
  },
  acoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  principal: {
    flexGrow: 1,
  },
});
