import React, { useState } from "react";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { Botao } from "../../../components/ui/botao";
import { ScreenContainer } from "../../../components/ui/screen-container";
import { SurfaceCard } from "../../../components/ui/surface-card";
import { Text } from "../../../components/ui/text";
import { mostrarToast } from "../../../components/ui/toast";
import type { RotinaPronta } from "../../../domain/training-engine/rotinas-prontas";
import { carregarCatalogo } from "../../../services/treino/catalogo-exercicios";
import { criarRotinasDoModelo } from "../../../services/treino/rotinas-service";
import { useSessaoAtiva } from "../../../services/treino/sessao-ativa";
import { usePlanAccent } from "../../../theme/plan-accent";
import { tokens } from "../../../theme/tokens";
import { tatil } from "../../../utils/haptics";
import { RadarRecuperacaoCard } from "./components/radar-recuperacao-card";
import { RotinaCard } from "./components/rotina-card";
import { RotinasProntasGrade } from "./components/rotinas-prontas-grade";
import { RotinasProntasSheet } from "./components/rotinas-prontas-sheet";
import { tempoRelativo, useRotinas } from "./use-rotinas";

function dataCurta(iso: string | null): { dia: string; mes: string } {
  const data = iso ? new Date(iso) : null;
  if (!data || Number.isNaN(data.getTime())) return { dia: "--", mes: "" };
  return {
    dia: String(data.getDate()).padStart(2, "0"),
    mes: data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
  };
}

export function RotinasScreen({ navigation, route }: any) {
  const emAba = route?.params?.emAba === true;
  const accent = usePlanAccent();
  const v = useRotinas(navigation);
  const rascunho = useSessaoAtiva((s) => s.rascunho);
  const [prontaAberta, setProntaAberta] = useState<string | null>(null);
  const [prontasVisivel, setProntasVisivel] = useState(false);
  const [adicionando, setAdicionando] = useState(false);

  const rascunhoDoAluno = rascunho && v.userId && rascunho.userId === v.userId ? rascunho : null;

  const abrirSessao = (params: Record<string, unknown>) => navigation.navigate("WorkoutSession", params);
  const iniciar = (id: string) => {
    if (rascunhoDoAluno && rascunhoDoAluno.treinoId === id) {
      abrirSessao({ treinoId: id, conexaoId: rascunhoDoAluno.conexaoId, retomar: true });
      return;
    }
    abrirSessao({ treinoId: id, conexaoId: null });
  };
  const versaoCurta = (id: string) => abrirSessao({ treinoId: id, conexaoId: null, versao: "30min" });
  const editar = (id: string) => navigation.navigate("WorkoutCreator", { isAutonomous: true, rotinaId: id });
  const criarRotina = () => navigation.navigate("WorkoutCreator", { isAutonomous: true, novaRotina: true });
  const repetir = (execucaoId: string, treinoId: string | null) => {
    if (treinoId && v.rotinas.some((rotina) => rotina.id === treinoId)) {
      iniciar(treinoId);
      return;
    }
    abrirSessao({ origem: "repetir", execucaoId, conexaoId: null });
  };

  const abrirPronta = (modeloId: string | null) => {
    setProntaAberta(modeloId);
    setProntasVisivel(true);
  };

  const adicionarModelo = async (modelo: RotinaPronta) => {
    if (!v.userId || adicionando) return;
    setAdicionando(true);
    try {
      const catalogo = await carregarCatalogo();
      const resultado = await criarRotinasDoModelo(v.userId, modelo, catalogo);
      tatil.sucesso();
      setProntasVisivel(false);
      mostrarToast({
        message: `${resultado.criadas.length} rotinas de ${modelo.nome} adicionadas`,
        tone: "sucesso",
        inTab: emAba,
      });
      v.atualizar();
    } catch (err: any) {
      tatil.erro();
      mostrarToast({ message: err?.message || "Não foi possível adicionar agora", tone: "destrutivo", inTab: emAba });
    } finally {
      setAdicionando(false);
    }
  };

  const sugerida = v.rotinas.find((rotina) => rotina.id === v.sugerida) || null;

  return (
    <ScreenContainer
      scroll
      inTab={emAba}
      refreshControl={<RefreshControl refreshing={v.atualizando} onRefresh={v.atualizar} tintColor={accent.primary} />}
      contentContainerStyle={styles.conteudo}
    >
      <StatusBar style="light" />
      <View style={styles.cabecalho}>
        <Text variant="kicker" tone="accent">
          Rotinas
        </Text>
        <Text variant="h1" tone="primary">
          Seu caderno de treinos
        </Text>
      </View>

      {v.carregando ? (
        <View style={styles.centro}>
          <ActivityIndicator color={accent.primary} />
        </View>
      ) : v.erro ? (
        <SurfaceCard>
          <Text variant="body" tone="secondary">
            {v.erro}
          </Text>
          <Botao title="Tentar de novo" variant="secondary" onPress={v.atualizar} style={styles.margemTopo} />
        </SurfaceCard>
      ) : (
        <>
          <RadarRecuperacaoCard
            estados={v.estados}
            rotinaSugerida={sugerida ? { id: sugerida.id, nome: sugerida.nome, grupos: sugerida.grupos } : null}
            temRotinas={v.rotinas.length > 0}
            onIniciar={iniciar}
            onCriar={criarRotina}
          />

          <View style={styles.secao}>
            <Text variant="h2" tone="primary" style={styles.flex}>
              Suas rotinas
            </Text>
            {v.rotinas.length > 0 ? (
              <View style={[styles.contador, { borderColor: accent.border, backgroundColor: accent.soft }]}>
                <Text variant="label" tabular style={{ color: accent.primary }}>
                  {v.rotinas.length}
                </Text>
              </View>
            ) : null}
          </View>

          <Botao
            title="Criar Rotina"
            variant="primary"
            fullWidth
            iconLeft={<Ionicons name="add" size={18} color={accent.primary} />}
            onPress={criarRotina}
          />

          {v.rotinas.length === 0 ? (
            <SurfaceCard level={2}>
              <View style={styles.vazio}>
                <View style={[styles.vazioIcone, { backgroundColor: accent.soft, borderColor: accent.border }]}>
                  <Ionicons name="book-outline" size={26} color={accent.primary} />
                </View>
                <Text variant="h2" tone="primary" style={styles.textoCentro}>
                  Monte sua primeira rotina
                </Text>
                <Text variant="body" tone="secondary" style={styles.textoCentro}>
                  Crie do seu jeito no editor ou comece por uma das rotinas prontas abaixo.
                </Text>
              </View>
            </SurfaceCard>
          ) : (
            v.rotinas.map((rotina, indice) => (
              <RotinaCard
                key={rotina.id}
                rotina={rotina}
                indice={indice}
                sugerida={rotina.id === v.sugerida}
                emAndamento={rascunhoDoAluno?.treinoId === rotina.id}
                onIniciar={iniciar}
                onVersaoCurta={versaoCurta}
                onEditar={editar}
              />
            ))
          )}

          <View style={[styles.secao, styles.margemTopo]}>
            <View style={styles.flex}>
              <Text variant="h2" tone="primary">
                Rotinas prontas
              </Text>
              <Text variant="caption" tone="secondary">
                Divisões clássicas com o catálogo do app. Depois você ajusta do seu jeito.
              </Text>
            </View>
          </View>
          <RotinasProntasGrade onAbrir={abrirPronta} />

          {v.recentes.length > 0 ? (
            <>
              <Text variant="h2" tone="primary" style={styles.margemTopo}>
                Treinos recentes
              </Text>
              <SurfaceCard level={1} padded={false}>
                {v.recentes.map((exec, indice) => {
                  const data = dataCurta(exec.dataIso);
                  return (
                    <View key={exec.id} style={[styles.recente, indice > 0 && styles.divisor]}>
                      <View style={styles.data}>
                        <Text variant="h3" tone="primary" tabular>
                          {data.dia}
                        </Text>
                        <Text variant="caption" tone="muted">
                          {data.mes}
                        </Text>
                      </View>
                      <View style={styles.flex}>
                        <Text variant="bodySemiBold" tone="primary" numberOfLines={1}>
                          {exec.nome}
                        </Text>
                        <Text variant="caption" tone="secondary" tabular numberOfLines={1}>
                          {[
                            tempoRelativo(exec.dataIso),
                            exec.duracaoMin ? `${exec.duracaoMin} min` : null,
                            exec.volumeKg ? `${exec.volumeKg.toLocaleString("pt-BR")} kg` : null,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </Text>
                      </View>
                      <Botao
                        title="Repetir"
                        variant="ghost"
                        size="sm"
                        iconLeft={<Ionicons name="repeat" size={14} color={accent.primary} />}
                        textStyle={{ color: accent.primary }}
                        onPress={() => repetir(exec.id, exec.treinoId)}
                      />
                    </View>
                  );
                })}
              </SurfaceCard>
            </>
          ) : null}
        </>
      )}

      <RotinasProntasSheet
        key={prontaAberta ?? "nenhuma"}
        visible={prontasVisivel}
        onClose={() => setProntasVisivel(false)}
        onAdicionar={adicionarModelo}
        adicionando={adicionando}
        modeloInicial={prontaAberta}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  conteudo: {
    gap: tokens.spacing.md,
    paddingTop: tokens.spacing.md,
  },
  cabecalho: {
    gap: 2,
  },
  centro: {
    paddingVertical: tokens.spacing.xxl,
    alignItems: "center",
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  secao: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
  },
  contador: {
    minWidth: 32,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
  },
  vazio: {
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  vazioIcone: {
    width: 56,
    height: 56,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  textoCentro: {
    textAlign: "center",
  },
  margemTopo: {
    marginTop: tokens.spacing.sm,
  },
  recente: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    minHeight: 64,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  data: {
    width: 44,
    alignItems: "center",
  },
  divisor: {
    borderTopWidth: 1,
    borderTopColor: tokens.borders.subtle,
  },
});
