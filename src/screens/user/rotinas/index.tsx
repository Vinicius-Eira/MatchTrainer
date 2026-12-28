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
import { RotinasProntasSheet } from "./components/rotinas-prontas-sheet";
import { tempoRelativo, useRotinas } from "./use-rotinas";

export function RotinasScreen({ navigation, route }: any) {
  const emAba = route?.params?.emAba === true;
  const accent = usePlanAccent();
  const v = useRotinas(navigation);
  const rascunho = useSessaoAtiva((s) => s.rascunho);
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
  const editar = (id: string) => navigation.navigate("RotinaEditor", { rotinaId: id });
  const novaRotina = () => navigation.navigate("RotinaEditor", {});
  const treinoLivre = () => abrirSessao({ origem: "livre", conexaoId: null });
  const repetir = (execucaoId: string, treinoId: string | null) => {
    if (treinoId && v.rotinas.some((rotina) => rotina.id === treinoId)) {
      iniciar(treinoId);
      return;
    }
    abrirSessao({ origem: "repetir", execucaoId, conexaoId: null });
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
        <Text variant="h2" tone="primary">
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
            rotinaSugerida={sugerida ? { id: sugerida.id, nome: sugerida.nome } : null}
            onIniciar={iniciar}
          />

          <View style={styles.acoesRapidas}>
            <Botao
              title="Treino livre"
              variant="secondary"
              style={styles.acaoRapida}
              iconLeft={<Ionicons name="flash-outline" size={16} color={tokens.text.primary} />}
              onPress={treinoLivre}
            />
            <Botao
              title="Rotinas prontas"
              variant="secondary"
              style={styles.acaoRapida}
              iconLeft={<Ionicons name="sparkles-outline" size={16} color={tokens.text.primary} />}
              onPress={() => setProntasVisivel(true)}
            />
          </View>

          <View style={styles.secao}>
            <Text variant="title" tone="primary" style={styles.flex}>
              Suas rotinas
            </Text>
            <Botao
              title="Nova rotina"
              variant="primary"
              size="sm"
              iconLeft={<Ionicons name="add" size={16} color={accent.primary} />}
              onPress={novaRotina}
            />
          </View>

          {v.rotinas.length === 0 ? (
            <SurfaceCard accent="primary" level={2}>
              <View style={styles.vazio}>
                <Ionicons name="book-outline" size={28} color={accent.primary} />
                <Text variant="title" tone="primary" style={styles.textoCentro}>
                  Monte sua primeira rotina
                </Text>
                <Text variant="body" tone="secondary" style={styles.textoCentro}>
                  Crie do zero, comece por uma rotina pronta ou faça um treino livre e salve no final.
                </Text>
                <Botao title="Criar rotina" variant="solid" fullWidth onPress={novaRotina} style={styles.margemTopo} />
              </View>
            </SurfaceCard>
          ) : (
            v.rotinas.map((rotina) => (
              <RotinaCard
                key={rotina.id}
                rotina={rotina}
                sugerida={rotina.id === v.sugerida}
                emAndamento={rascunhoDoAluno?.treinoId === rotina.id}
                onIniciar={iniciar}
                onVersaoCurta={versaoCurta}
                onEditar={editar}
              />
            ))
          )}

          {v.recentes.length > 0 ? (
            <>
              <Text variant="title" tone="primary" style={styles.margemTopo}>
                Treinos recentes
              </Text>
              <SurfaceCard level={1} padded={false}>
                {v.recentes.map((exec, indice) => (
                  <View key={exec.id} style={[styles.recente, indice > 0 && styles.divisor]}>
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
                ))}
              </SurfaceCard>
            </>
          ) : null}
        </>
      )}

      <RotinasProntasSheet
        visible={prontasVisivel}
        onClose={() => setProntasVisivel(false)}
        onAdicionar={adicionarModelo}
        adicionando={adicionando}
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
  acoesRapidas: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  acaoRapida: {
    flexGrow: 1,
    flexBasis: 140,
  },
  secao: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
  },
  vazio: {
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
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
    gap: tokens.spacing.sm,
    minHeight: 60,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  divisor: {
    borderTopWidth: 1,
    borderTopColor: tokens.borders.subtle,
  },
});
