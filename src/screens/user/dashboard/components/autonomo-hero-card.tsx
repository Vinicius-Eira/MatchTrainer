import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Botao } from "../../../../components/ui/botao";
import { Chip } from "../../../../components/ui/chip";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { useResponsive } from "../../../../utils/responsive";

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
  const accent = usePlanAccent();
  const { isCompact, isShortScreen } = useResponsive();
  const selecionada = rotinas.find((r) => r.id === selecionadaId) || rotinas[0] || null;
  const compacto = isCompact || isShortScreen;

  if (!selecionada) {
    return (
      <SurfaceCard accent="primary" level={2} style={[s.card, { borderColor: accent.border }]}>
        <LinearGradient
          colors={[accent.soft, "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.9, y: 0.9 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[s.emptyWrap, compacto && s.emptyWrapCompact]}>
          <View style={[s.emptyIconRing, { backgroundColor: accent.soft, borderColor: accent.border }]}>
            <MaterialCommunityIcons name="dumbbell" size={compacto ? 24 : 28} color={accent.primary} />
          </View>
          <Text variant="h2" tone="primary" style={s.emptyTitle}>
            Monte sua primeira rotina
          </Text>
          <Text variant="body" tone="secondary" style={s.emptyDesc}>
            Leva 2 minutos. Depois é só abrir o app e começar com 1 toque.
          </Text>
          <Botao
            title="Criar rotina"
            variant="primary"
            size="lg"
            fullWidth
            onPress={onNovoTreino}
            iconLeft={<Ionicons name="add" size={19} color={accent.primary} />}
            style={s.emptyCta}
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
  const isSugerida = selecionada.id === sugeridaId;

  return (
    <SurfaceCard accent="primary" level={2} style={[s.card, { borderColor: accent.border }]}>
      <LinearGradient
        colors={[accent.soft, "rgba(19, 19, 27, 0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 0.75 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={s.kickerRow}>
        <View style={[s.kickerDot, { backgroundColor: accent.primary }]} />
        <Text variant="kicker" style={{ color: accent.primary }} numberOfLines={1}>
          {isSugerida ? "Próximo do seu rodízio" : "Treino escolhido"}
        </Text>
      </View>

      <Text
        variant={compacto ? "h2" : "h1"}
        tone="primary"
        numberOfLines={2}
        style={s.heroTitle}
      >
        {selecionada.nome}
      </Text>

      <View style={s.metaRow}>
        <Ionicons name="time-outline" size={13} color={tokens.text.secondary} />
        <Text variant="caption" tabular tone="secondary" numberOfLines={1} style={s.metaText}>
          {meta}
        </Text>
      </View>

      {rotinas.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
          style={[s.chipsScroll, compacto && s.chipsScrollCompact]}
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
        iconRight={<Ionicons name={emAberto ? "play-forward" : "play"} size={18} color={accent.onPrimary} />}
        style={[s.cta, compacto && s.ctaCompact]}
      />
    </SurfaceCard>
  );
}

const s = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  emptyWrap: {
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  emptyWrapCompact: {
    gap: tokens.spacing.xs,
    paddingVertical: tokens.spacing.xxs,
  },
  emptyIconRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    textAlign: "center",
  },
  emptyDesc: {
    textAlign: "center",
    maxWidth: 300,
  },
  emptyCta: {
    marginTop: tokens.spacing.md,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  kickerDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  heroTitle: {
    marginTop: 7,
    letterSpacing: 0.7,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 5,
  },
  metaText: {
    flex: 1,
  },
  chipsScroll: {
    marginTop: tokens.spacing.md,
    marginHorizontal: -2,
  },
  chipsScrollCompact: {
    marginTop: tokens.spacing.sm,
  },
  chipsRow: {
    gap: tokens.spacing.sm,
    paddingVertical: 2,
  },
  cta: {
    marginTop: tokens.spacing.lg,
  },
  ctaCompact: {
    marginTop: tokens.spacing.md,
  },
});
