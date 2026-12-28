import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { Botao } from "../../../../components/ui/botao";
import { Chip } from "../../../../components/ui/chip";
import { ScreenContainer } from "../../../../components/ui/screen-container";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text, TextInput } from "../../../../components/ui/text";
import { ROTULO_GRUPO } from "../../../../domain/training-engine/grupos-musculares";
import type { ResumoVitoria } from "../../../../services/treino/finalizar-treino";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { tatil } from "../../../../utils/haptics";
import { useResponsive } from "../../../../utils/responsive";
import { MuscleHeatmapCompacto } from "../progress/strength-overview/components/muscle-heatmap-svg";
import { Celebracao } from "./components/celebracao";
import {
  ESFORCOS,
  formatarDuracao,
  formatarKgInteiro,
  formatarKgPr,
  useVitoria,
  variacaoVolume,
} from "./use-vitoria";

const DIAS = ["S", "T", "Q", "Q", "S", "S", "D"];

function Metrica({ rotulo, valor, detalhe, tomDetalhe }: { rotulo: string; valor: string; detalhe?: string | null; tomDetalhe?: "sucesso" | "aviso" | "secondary" }) {
  return (
    <SurfaceCard level={1} style={styles.metrica}>
      <Text variant="caption" tone="secondary" numberOfLines={1}>
        {rotulo}
      </Text>
      <Text variant="metric" tone="primary" tabular numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      {detalhe ? (
        <Text variant="caption" tone={tomDetalhe || "secondary"} tabular numberOfLines={1}>
          {detalhe}
        </Text>
      ) : null}
    </SurfaceCard>
  );
}

export function WorkoutCompletion({ route, navigation }: any) {
  const resumo: ResumoVitoria | null = route?.params?.resumo ?? null;
  const accent = usePlanAccent();
  const { isTablet, insets } = useResponsive();
  const v = useVitoria(resumo);

  useEffect(() => {
    if (resumo) tatil.sucesso();
  }, [resumo]);

  const concluir = () => navigation.popToTop();

  if (!resumo) {
    return (
      <ScreenContainer edges={["top", "bottom", "left", "right"]} contentContainerStyle={styles.centro}>
        <Ionicons name="checkmark-done" size={44} color={accent.primary} />
        <Text variant="title" tone="primary" style={styles.textoCentro}>
          Treino salvo
        </Text>
        <Botao title="Voltar ao início" variant="solid" fullWidth onPress={concluir} />
      </ScreenContainer>
    );
  }

  const variacao = variacaoVolume(resumo.volumeKg, resumo.volumeUltimaVez);
  const temRecorde = resumo.recordes.length > 0;
  const largura = isTablet ? "23%" : "47%";

  const footer = (
    <View style={[styles.rodape, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
      <Botao
        title="Compartilhar treino"
        variant="solid"
        fullWidth
        iconLeft={<Ionicons name="share-social" size={18} color={accent.onPrimary} />}
        onPress={() => navigation.navigate("CompartilharTreino", { resumo })}
      />
      <Botao title="Concluir" variant="secondary" fullWidth onPress={concluir} />
    </View>
  );

  return (
    <ScreenContainer scroll keyboardAvoiding edges={["top", "left", "right"]} footer={footer} contentContainerStyle={styles.conteudo}>
      <StatusBar style="light" />
      <Celebracao cor={accent.primary} corSecundaria={tokens.semantic.pr.color} recorde={temRecorde} />
      <View style={styles.cabecalho}>
        <Text variant="kicker" tone={temRecorde ? "pr" : "accent"} style={styles.textoCentro}>
          {temRecorde ? `${resumo.recordes.length} ${resumo.recordes.length === 1 ? "recorde novo" : "recordes novos"}` : "Treino concluído"}
        </Text>
        <Text variant="h2" tone="primary" style={styles.textoCentro} numberOfLines={2}>
          {resumo.treinoNome}
        </Text>
        <Text variant="body" tone="secondary" style={styles.textoCentro}>
          Já está salvo no seu histórico.
        </Text>
      </View>

      <View style={styles.grade}>
        <View style={{ width: largura }}>
          <Metrica rotulo="Duração" valor={formatarDuracao(resumo.tempoTotalSeg)} />
        </View>
        <View style={{ width: largura }}>
          <Metrica
            rotulo="Volume total"
            valor={`${formatarKgInteiro(resumo.volumeKg)} kg`}
            detalhe={variacao === null ? null : `${variacao >= 0 ? "+" : "−"}${Math.abs(variacao)}% vs última vez`}
            tomDetalhe={variacao === null ? "secondary" : variacao >= 0 ? "sucesso" : "aviso"}
          />
        </View>
        <View style={{ width: largura }}>
          <Metrica rotulo="Séries" valor={`${resumo.seriesFeitas}/${resumo.seriesTotal}`} />
        </View>
        <View style={{ width: largura }}>
          <Metrica rotulo="Repetições" valor={resumo.totalReps.toLocaleString("pt-BR")} />
        </View>
      </View>

      {temRecorde ? (
        <SurfaceCard level={1} style={{ borderColor: tokens.semantic.pr.border, backgroundColor: tokens.semantic.pr.soft }}>
          <View style={styles.linhaTitulo}>
            <Ionicons name="trophy" size={18} color={tokens.semantic.pr.color} />
            <Text variant="title" tone="pr">
              Recordes pessoais
            </Text>
          </View>
          {resumo.recordes.map((recorde) => (
            <View key={recorde.nome} style={styles.recorde}>
              <View style={styles.flex}>
                <Text variant="bodySemiBold" tone="primary" numberOfLines={2}>
                  {recorde.nome}
                </Text>
                <Text variant="caption" tone="secondary">
                  {recorde.tipo === "carga" ? "Maior carga" : "Força estimada (1RM)"}
                </Text>
              </View>
              <Text variant="bodySemiBold" tabular tone="secondary">
                {formatarKgPr(recorde.antesKg)}
              </Text>
              <Ionicons name="arrow-forward" size={14} color={tokens.semantic.pr.color} />
              <Text variant="title" tabular tone="pr">
                {formatarKgPr(recorde.depoisKg)} kg
              </Text>
            </View>
          ))}
        </SurfaceCard>
      ) : null}

      {v.habito ? (
        <SurfaceCard level={1}>
          <View style={styles.linhaTitulo}>
            <Ionicons name="flame" size={18} color={accent.primary} />
            <Text variant="title" tone="primary" style={styles.flex}>
              Meta da semana
            </Text>
            <Text variant="bodySemiBold" tabular tone={v.habito.feitosNaSemana >= v.habito.meta ? "sucesso" : "primary"}>
              {Math.min(v.habito.feitosNaSemana, 99)}/{v.habito.meta}
            </Text>
          </View>
          <View style={styles.dias}>
            {v.habito.diasDaSemana.map((feito, indice) => (
              <View key={indice} style={styles.dia}>
                <View
                  style={[
                    styles.bolinha,
                    feito
                      ? { backgroundColor: accent.primary, borderColor: accent.primary }
                      : { borderColor: indice === v.habito?.indiceHoje ? accent.border : tokens.borders.default },
                  ]}
                >
                  {feito ? <Ionicons name="checkmark" size={14} color={accent.onPrimary} /> : null}
                </View>
                <Text variant="caption" tone={indice === v.habito?.indiceHoje ? "primary" : "muted"}>
                  {DIAS[indice]}
                </Text>
              </View>
            ))}
          </View>
          <Text variant="caption" tone="secondary" style={styles.margemTopo}>
            {v.habito.feitosNaSemana >= v.habito.meta
              ? `Meta batida! ${v.habito.sequenciaSemanas > 1 ? `${v.habito.sequenciaSemanas} semanas seguidas.` : "Primeira semana da sequência."}`
              : `Faltam ${v.habito.meta - v.habito.feitosNaSemana} para bater a meta${v.habito.sequenciaSemanas > 0 ? ` e manter ${v.habito.sequenciaSemanas} ${v.habito.sequenciaSemanas === 1 ? "semana" : "semanas"} seguidas` : ""}.`}
          </Text>
        </SurfaceCard>
      ) : null}

      {resumo.grupos.length > 0 ? (
        <SurfaceCard level={1}>
          <Text variant="title" tone="primary">
            Músculos de hoje
          </Text>
          <View style={styles.mapa}>
            <MuscleHeatmapCompacto zonas={v.zonas} cor={accent.primary} largura={isTablet ? 110 : 84} />
            <View style={styles.grupos}>
              {resumo.grupos.slice(0, 6).map((grupo) => (
                <View key={grupo.grupo} style={styles.grupo}>
                  <Text variant="bodySemiBold" tone="primary" numberOfLines={1} style={styles.flex}>
                    {ROTULO_GRUPO[grupo.grupo]}
                  </Text>
                  <Text variant="caption" tone="secondary" tabular>
                    {grupo.series} {grupo.series === 1 ? "série" : "séries"}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </SurfaceCard>
      ) : null}

      <SurfaceCard level={1}>
        <Text variant="title" tone="primary">
          Como foi?
        </Text>
        <Text variant="caption" tone="secondary">
          Opcional. Ajuda a calibrar as próximas sugestões de carga.
        </Text>
        <View style={styles.chips}>
          {ESFORCOS.map((opcao) => (
            <Chip
              key={opcao.valor}
              label={opcao.rotulo}
              selected={v.esforco === opcao.valor}
              onPress={() => v.registrarEsforco(opcao.valor)}
            />
          ))}
        </View>
        {resumo.conexaoId ? (
          <View style={styles.recado}>
            {v.recadoEnviado ? (
              <Text variant="caption" tone="sucesso">
                Recado enviado para o seu personal.
              </Text>
            ) : (
              <>
                <TextInput
                  value={v.recado}
                  onChangeText={v.setRecado}
                  placeholder="Recado para o personal (opcional)"
                  placeholderTextColor={tokens.text.muted}
                  multiline
                  maxLength={500}
                  style={styles.input}
                />
                {v.recado.trim() ? (
                  <Botao title="Enviar recado" variant="primary" size="sm" loading={v.enviandoRecado} onPress={v.enviarRecado} />
                ) : null}
              </>
            )}
          </View>
        ) : null}
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  conteudo: {
    gap: tokens.spacing.md,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.lg,
  },
  centro: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.md,
  },
  textoCentro: {
    textAlign: "center",
  },
  cabecalho: {
    gap: 4,
    marginTop: -tokens.spacing.sm,
  },
  grade: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: tokens.spacing.sm,
  },
  metrica: {
    gap: 2,
    minHeight: 92,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  linhaTitulo: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  recorde: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  dias: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: tokens.spacing.md,
  },
  dia: {
    alignItems: "center",
    gap: 4,
  },
  bolinha: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  margemTopo: {
    marginTop: tokens.spacing.sm,
  },
  mapa: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: tokens.spacing.lg,
    marginTop: tokens.spacing.md,
  },
  grupos: {
    flex: 1,
    minWidth: 140,
    gap: tokens.spacing.sm,
  },
  grupo: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  recado: {
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.md,
  },
  input: {
    minHeight: 72,
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    backgroundColor: tokens.surfaces.surface2,
    color: tokens.text.primary,
    textAlignVertical: "top",
  },
  rodape: {
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: tokens.borders.subtle,
    backgroundColor: tokens.surfaces.canvas,
  },
});
