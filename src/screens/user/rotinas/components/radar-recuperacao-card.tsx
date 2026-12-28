import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../../components/ui/botao";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { rotuloDosGrupos, type GrupoCanonico } from "../../../../domain/training-engine/grupos-musculares";
import {
  estadoPorZona,
  textoDoRadar,
  ZONAS_CORPO,
  type EstadoGrupo,
  type EstadoZona,
} from "../../../../domain/training-engine/recuperacao";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { useResponsive } from "../../../../utils/responsive";
import {
  MuscleHeatmapEstados,
  type CorDaZona,
  type MuscleZoneId,
} from "../../training/progress/strength-overview/components/muscle-heatmap-svg";

interface RadarRecuperacaoCardProps {
  estados: Record<GrupoCanonico, EstadoGrupo>;
  rotinaSugerida: { id: string; nome: string; grupos: GrupoCanonico[] } | null;
  temRotinas: boolean;
  onIniciar: (id: string) => void;
  onCriar: () => void;
}

const COR_PRONTO = tokens.semantic.sucesso.color;
const COR_RECUPERANDO = tokens.semantic.aviso.color;

function comAlfa(hex: string, alfa: number): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const valor = Math.round(Math.max(0, Math.min(1, alfa)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${valor}`;
}

function corDaZona(estado: EstadoZona): CorDaZona {
  if (estado.pronto) {
    return { fill: comAlfa(COR_PRONTO, estado.treinadaRecente ? 0.62 : 0.4), stroke: COR_PRONTO };
  }
  return { fill: comAlfa(COR_RECUPERANDO, 0.28 + (1 - estado.progresso) * 0.42), stroke: COR_RECUPERANDO };
}

function textoDoStatus(estado: EstadoZona): string {
  if (estado.pronto) return "Pronto";
  return `${estado.horasRestantes}h`;
}

function ItemZona({ estado }: { estado: EstadoZona }) {
  const cor = estado.pronto ? COR_PRONTO : COR_RECUPERANDO;
  return (
    <View style={styles.zona}>
      <View style={styles.zonaTopo}>
        <View style={[styles.ponto, { backgroundColor: cor }]} />
        <Text variant="label" tone="primary" numberOfLines={1} style={styles.flex}>
          {estado.rotulo}
        </Text>
        <Text variant="label" tabular numberOfLines={1} style={{ color: cor }}>
          {textoDoStatus(estado)}
        </Text>
      </View>
      <View style={styles.trilho}>
        <View style={[styles.barra, { width: `${Math.round(estado.progresso * 100)}%`, backgroundColor: cor }]} />
      </View>
      {!estado.pronto && estado.grupoLimitante ? (
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {estado.grupoLimitante} em recuperação
        </Text>
      ) : null}
    </View>
  );
}

export function RadarRecuperacaoCard({ estados, rotinaSugerida, temRotinas, onIniciar, onCriar }: RadarRecuperacaoCardProps) {
  const accent = usePlanAccent();
  const { width, contentMaxWidth, horizontalPadding, isCompact } = useResponsive();
  const larguraUtil = Math.min(width, contentMaxWidth) - horizontalPadding * 2 - (isCompact ? 28 : 36);
  const emLinha = larguraUtil >= 440;
  const larguraCorpo = Math.round(
    Math.max(74, Math.min(emLinha ? 104 : 112, ((emLinha ? larguraUtil * 0.46 : larguraUtil) - 16) / 2))
  );

  const zonas = useMemo(() => estadoPorZona(estados), [estados]);
  const lista = ZONAS_CORPO.map((zona) => zonas[zona]);
  const prontas = lista.filter((estado) => estado.pronto).length;
  const cores = useMemo(() => {
    const mapa: Partial<Record<MuscleZoneId, CorDaZona>> = {};
    ZONAS_CORPO.forEach((zona) => {
      mapa[zona] = corDaZona(zonas[zona]);
    });
    return mapa;
  }, [zonas]);

  return (
    <SurfaceCard level={1} accent="primary">
      <View style={styles.topo}>
        <View style={styles.flex}>
          <View style={styles.kickerLinha}>
            <Ionicons name="pulse" size={14} color={accent.primary} />
            <Text variant="kicker" tone="accent" numberOfLines={1}>
              Radar de recuperação
            </Text>
          </View>
          <Text variant="h2" tone="primary" numberOfLines={1}>
            Seu corpo hoje
          </Text>
        </View>
        <View style={[styles.selo, { borderColor: tokens.semantic.sucesso.border, backgroundColor: tokens.semantic.sucesso.soft }]}>
          <Text variant="label" tabular style={{ color: COR_PRONTO }}>
            {prontas}/{lista.length}
          </Text>
          <Text variant="caption" tone="secondary">
            prontos
          </Text>
        </View>
      </View>

      <Text variant="body" tone="secondary" style={styles.resumo}>
        {textoDoRadar(estados)}
      </Text>

      <View style={[styles.palco, emLinha && styles.palcoLinha]}>
        <View style={[styles.mapa, emLinha && styles.mapaLinha]}>
          <MuscleHeatmapEstados cores={cores} largura={larguraCorpo} corRotulo={tokens.text.muted} />
        </View>
        <View style={[styles.grade, emLinha && styles.gradeLinha]}>
          {lista.map((estado) => (
            <View key={estado.zona} style={emLinha ? styles.celulaLinha : styles.celula}>
              <ItemZona estado={estado} />
            </View>
          ))}
        </View>
      </View>

      <View style={styles.legenda}>
        <View style={styles.legendaItem}>
          <View style={[styles.ponto, { backgroundColor: COR_PRONTO }]} />
          <Text variant="caption" tone="secondary">
            Pronto para treinar
          </Text>
        </View>
        <View style={styles.legendaItem}>
          <View style={[styles.ponto, { backgroundColor: COR_RECUPERANDO }]} />
          <Text variant="caption" tone="secondary">
            Em recuperação
          </Text>
        </View>
      </View>

      <View style={[styles.sugestao, { borderColor: accent.border, backgroundColor: accent.soft }]}>
        {rotinaSugerida ? (
          <>
            <View style={styles.flex}>
              <Text variant="kicker" tone="accent" numberOfLines={1}>
                Melhor rotina para hoje
              </Text>
              <Text variant="h2" tone="primary" numberOfLines={2}>
                {rotinaSugerida.nome}
              </Text>
              {rotinaSugerida.grupos.length > 0 ? (
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {rotuloDosGrupos(rotinaSugerida.grupos, 3)}
                </Text>
              ) : null}
            </View>
            <Botao
              title="Iniciar"
              variant="solid"
              size="sm"
              iconLeft={<Ionicons name="play" size={14} color={accent.onPrimary} />}
              onPress={() => onIniciar(rotinaSugerida.id)}
            />
          </>
        ) : (
          <>
            <View style={styles.flex}>
              <Text variant="kicker" tone="accent" numberOfLines={1}>
                {temRotinas ? "Tudo pronto" : "Comece por aqui"}
              </Text>
              <Text variant="bodySemiBold" tone="primary" numberOfLines={2}>
                {temRotinas ? "Escolha qualquer rotina abaixo." : "Crie sua primeira rotina para receber a sugestão do dia."}
              </Text>
            </View>
            {temRotinas ? null : <Botao title="Criar" variant="primary" size="sm" onPress={onCriar} />}
          </>
        )}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  topo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: tokens.spacing.md,
  },
  kickerLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  selo: {
    alignItems: "center",
    minWidth: 60,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 6,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
  },
  resumo: {
    marginTop: tokens.spacing.xs,
  },
  palco: {
    marginTop: tokens.spacing.md,
    gap: tokens.spacing.md,
  },
  palcoLinha: {
    flexDirection: "row",
    alignItems: "center",
  },
  mapa: {
    alignItems: "center",
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.surfaces.surface2,
    borderWidth: 1,
    borderColor: tokens.borders.subtle,
  },
  mapaLinha: {
    flexBasis: "46%",
    flexGrow: 0,
    flexShrink: 0,
    paddingHorizontal: tokens.spacing.sm,
  },
  grade: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: tokens.spacing.sm,
    columnGap: tokens.spacing.md,
  },
  gradeLinha: {
    flex: 1,
    minWidth: 0,
    flexDirection: "column",
    flexWrap: "nowrap",
  },
  celula: {
    flexBasis: "46%",
    flexGrow: 1,
    minWidth: 0,
  },
  celulaLinha: {
    width: "100%",
  },
  zona: {
    gap: 4,
  },
  zonaTopo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ponto: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  trilho: {
    height: 5,
    borderRadius: 3,
    backgroundColor: tokens.surfaces.surface3,
    overflow: "hidden",
  },
  barra: {
    height: 5,
    borderRadius: 3,
  },
  legenda: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: tokens.spacing.lg,
    rowGap: 4,
    marginTop: tokens.spacing.md,
  },
  legendaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sugestao: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    marginTop: tokens.spacing.md,
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
  },
});
