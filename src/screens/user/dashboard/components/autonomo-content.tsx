import React, { useEffect, useMemo, useState } from "react";
import { Image, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Chip } from "../../../../components/ui/chip";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { ProBadge } from "../../../../components/ui/pro-badge";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text } from "../../../../components/ui/text";
import { type FeatureKey } from "../../../../contexts/entitlements-context";
import { horarioHabitual, insightDoDia, resumirHabito } from "../../../../domain/training-engine/habito";
import { proximoTreinoDoRodizio, sequenciaDoRodizio } from "../../../../domain/training-engine/rodizio";
import { agendarHorarioHabitual, agendarMetaEmRisco } from "../../../../services/notificacoes/lembretes-locais";
import { useSessaoAtiva } from "../../../../services/treino/sessao-ativa";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { useResponsive, useTabBarClearance } from "../../../../utils/responsive";
import { parsePreferenciasAluno } from "../../../onboarding/aluno-setup/aluno-onboarding-routing";
import { styles } from "../styles";
import type { DashboardFeedbackState } from "../use-dashboard";
import { AutonomoHeroCard, type RotinaHoje } from "./autonomo-hero-card";
import { AutonomoMetaSemanal } from "./autonomo-meta-semanal";
import { AutonomoResgateCard } from "./autonomo-resgate-card";

interface AutonomoContentProps {
  aluno: any;
  emAba?: boolean;
  treinoHoje?: any;
  execucoes: any[];
  programa: any;
  refreshing: boolean;
  modalLogoutVisivel: boolean;
  saindoConta: boolean;
  feedbackModal: DashboardFeedbackState;
  hasFeature: (key: FeatureKey) => boolean;
  navigation: any;
  onRefresh: () => void;
  handleLogout: () => void;
  confirmarLogout: () => void;
  fecharModalLogout: () => void;
  closeFeedback: () => void;
  handleFeedbackConfirm: () => void;
  irParaMeuPerfil: () => void;
  mudarParaMatch: () => void;
  showProBloqueado: () => void;
}

function semanasDoPrograma(programa: any): any[] {
  if (!programa) return [];
  if (Array.isArray(programa.training_weeks) && programa.training_weeks.length > 0) return programa.training_weeks;
  if (Array.isArray(programa.workout_days) && programa.workout_days.length > 0) {
    return [{ id: "legacy", name: "Semana 1", workout_days: programa.workout_days }];
  }
  return [];
}

function dataCurta(data: Date): string {
  const texto = data.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" }).replace(".", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function AutonomoContent({
  aluno, emAba = false, treinoHoje, execucoes, programa, refreshing,
  modalLogoutVisivel, saindoConta, feedbackModal, hasFeature, navigation,
  onRefresh, handleLogout, confirmarLogout, fecharModalLogout,
  closeFeedback, handleFeedbackConfirm, irParaMeuPerfil, mudarParaMatch, showProBloqueado,
}: AutonomoContentProps) {
  const [imgErroAluno, setImgErroAluno] = useState(false);
  const [rotinaEscolhida, setRotinaEscolhida] = useState<string | null>(null);
  const { horizontalPadding, contentMaxWidth, isCompact, isShortScreen, insets } = useResponsive();
  const accent = usePlanAccent();
  const tabClearance = useTabBarClearance(emAba);
  const rascunho = useSessaoAtiva((s) => s.rascunho);
  const prefsAluno = parsePreferenciasAluno(aluno?.preferencias);
  const aguardandoMatch = Boolean(aluno?.aguardando_match || prefsAluno.aguardando_match);
  const bioBloqueada = !hasFeature("bioimpedancia_ia");
  const listaExecucoes = useMemo(() => (Array.isArray(execucoes) ? execucoes : []), [execucoes]);

  const rascunhoDoAluno = rascunho && aluno?.id && rascunho.userId === aluno.id ? rascunho : null;

  const semanas = useMemo(() => semanasDoPrograma(programa), [programa]);
  const rotinas: RotinaHoje[] = useMemo(
    () =>
      sequenciaDoRodizio(semanas).map((item: any) => ({
        id: String(item.dia.id),
        nome: item.dia.name || "Treino",
        nomeSemana: item.nomeSemana,
        qtdExercicios: Array.isArray(item.dia.planned_exercises) ? item.dia.planned_exercises.length : 0,
      })),
    [semanas]
  );
  const treinoHojeId = treinoHoje?.id ? String(treinoHoje.id) : null;
  const sugeridaId = useMemo(() => {
    const alvo = proximoTreinoDoRodizio(semanas, listaExecucoes.map((e: any) => e.treino_id));
    return alvo ? String(alvo.dia.id) : treinoHojeId;
  }, [listaExecucoes, semanas, treinoHojeId]);
  const selecionadaId = rotinaEscolhida && rotinas.some((r) => r.id === rotinaEscolhida) ? rotinaEscolhida : sugeridaId;
  const rotinaSelecionada = rotinas.find((r) => r.id === selecionadaId) || null;

  const resumo = useMemo(() => resumirHabito(listaExecucoes, aluno?.frequencia_treino), [aluno?.frequencia_treino, listaExecucoes]);
  const insight = useMemo(
    () => insightDoDia(resumo, listaExecucoes, rotinaSelecionada ? { id: rotinaSelecionada.id, nome: rotinaSelecionada.nome } : null),
    [listaExecucoes, resumo, rotinaSelecionada]
  );
  const nomeSugerido = rotinas.find((r) => r.id === sugeridaId)?.nome ?? null;

  useEffect(() => {
    if (!aluno?.id) return;
    agendarHorarioHabitual(horarioHabitual(listaExecucoes), nomeSugerido, resumo.treinouHoje);
    agendarMetaEmRisco(resumo.meta, resumo.feitosNaSemana);
  }, [aluno?.id, listaExecucoes, nomeSugerido, resumo.feitosNaSemana, resumo.meta, resumo.treinouHoje]);

  const abrirSessao = (parametros: Record<string, unknown>) => navigation.navigate("WorkoutSession", parametros);
  const comecar = (id: string) => {
    if (rascunhoDoAluno && rascunhoDoAluno.treinoId === id) {
      abrirSessao({ treinoId: id, conexaoId: rascunhoDoAluno.conexaoId, retomar: true });
      return;
    }
    abrirSessao({ treinoId: id, conexaoId: null });
  };
  const abrirNovoTreino = () => navigation.navigate("WorkoutCreator", { isAutonomous: true, novaRotina: true });
  const abrirBioimpedancia = () => {
    if (bioBloqueada) { showProBloqueado(); return; }
    navigation.navigate("Bioimpedancia", { autonomo: true });
  };

  const larguraConteudo = Math.min(contentMaxWidth, 640);
  const sequencia = resumo.sequenciaSemanas;
  const compacto = isCompact || isShortScreen;

  return (
    <View style={s.root}>
      <StatusBar style="light" />

      <View
        style={[
          s.headerBar,
          {
            paddingTop: Math.max(insets.top, 12) + (compacto ? 2 : 6),
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View style={[s.headerInner, { maxWidth: larguraConteudo }]}>
          <TouchableOpacity
            style={s.userTap}
            activeOpacity={0.8}
            onPress={() => (emAba ? navigation.navigate("AutonomoPerfil") : irParaMeuPerfil())}
          >
            {aluno.foto_url && !imgErroAluno ? (
              <Image
                source={{ uri: aluno.foto_url }}
                style={[s.avatar, { borderColor: accent.border }]}
                onError={() => setImgErroAluno(true)}
              />
            ) : (
              <View style={[s.avatarFallback, { borderColor: accent.border }]}>
                <Ionicons name="person" size={18} color={tokens.text.muted} />
              </View>
            )}
            <View style={s.userTexts}>
              <Text variant="h3" tone="primary" numberOfLines={1}>
                Olá, {aluno.nome?.split(" ")[0] || "atleta"}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {dataCurta(new Date())}
              </Text>
            </View>
          </TouchableOpacity>

          <Chip
            label={
              sequencia > 0
                ? isCompact
                  ? `${sequencia} sem.`
                  : `${sequencia} ${sequencia === 1 ? "semana" : "semanas"}`
                : isCompact
                  ? "0 sem."
                  : "Sequência 0"
            }
            icon="flame"
            tone="pr"
            size="sm"
            selected={sequencia > 0}
            accessibilityLabel={`Sequência de ${sequencia} semanas batendo a meta`}
          />
          {!emAba ? (
            <TouchableOpacity style={[styles.btnIcon, { backgroundColor: "rgba(255, 59, 48, 0.1)" }]} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          s.scrollContent,
          {
            maxWidth: larguraConteudo + horizontalPadding * 2,
            paddingHorizontal: horizontalPadding,
            paddingTop: compacto ? tokens.spacing.md : tokens.spacing.lg,
            paddingBottom: emAba ? tabClearance.contentPaddingBottom : Math.max(insets.bottom, 16) + tokens.spacing.xxl,
            gap: compacto ? tokens.spacing.sm + 2 : tokens.spacing.md,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}
      >
        {rascunhoDoAluno ? <AutonomoResgateCard rascunho={rascunhoDoAluno} onAbrir={abrirSessao} /> : null}

        <AutonomoHeroCard
          rotinas={rotinas}
          selecionadaId={selecionadaId}
          sugeridaId={sugeridaId}
          duracaoMediaMin={resumo.duracaoMediaMin}
          rotinaEmAberto={rascunhoDoAluno?.treinoId ?? null}
          onSelecionar={setRotinaEscolhida}
          onComecar={comecar}
          onNovoTreino={abrirNovoTreino}
        />

        <AutonomoMetaSemanal resumo={resumo} insight={insight} />

        <SurfaceCard
          level={1}
          onPress={abrirBioimpedancia}
          style={[s.utilityCard, { borderColor: bioBloqueada ? tokens.borders.default : accent.border }]}
        >
          <LinearGradient colors={[accent.soft, "transparent"]} style={StyleSheet.absoluteFill} />
          <View style={s.utilityRow}>
            <View style={[s.utilityIconBox, { backgroundColor: accent.soft, borderColor: accent.border }]}>
              <Ionicons name="body-outline" size={20} color={accent.primary} />
            </View>
            <View style={s.utilityTexts}>
              <Text variant="title" tone="primary" numberOfLines={1}>
                Bioimpedância com IA
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                Leitura de laudos e histórico
              </Text>
            </View>
            {bioBloqueada ? (
              <ProBadge tier="pro" compact />
            ) : (
              <Ionicons name="chevron-forward" size={18} color={accent.primary} />
            )}
          </View>
        </SurfaceCard>

        <SurfaceCard
          level={1}
          onPress={mudarParaMatch}
          style={[s.matchCard, { borderColor: accent.border }]}
        >
          <LinearGradient
            colors={[accent.soft, "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={s.matchRow}>
            <View style={s.matchTexts}>
              <Text variant="title" tone="primary" numberOfLines={2}>
                {aguardandoMatch ? "Suas preferências de Match estão salvas" : "Quer acompanhamento profissional?"}
              </Text>
              <Text variant="caption" tone="secondary" style={s.matchDesc} numberOfLines={2}>
                {aguardandoMatch
                  ? "Continue treinando por aqui e volte à busca de personal quando quiser."
                  : "Encontre o personal ideal para o seu objetivo via Match."}
              </Text>
            </View>
            <View style={[s.matchPillBtn, { borderColor: accent.primary, backgroundColor: "transparent" }]}>
              <Text variant="kicker" style={{ color: accent.primary }} numberOfLines={1}>
                {aguardandoMatch ? "Buscar" : "Match"}
              </Text>
              <Ionicons name="arrow-forward" size={13} color={accent.primary} />
            </View>
          </View>
        </SurfaceCard>
      </ScrollView>

      <FeedbackModal
        visible={modalLogoutVisivel}
        variant="danger"
        title="Sair da Conta"
        message="Deseja realmente desconectar sua conta deste dispositivo?"
        confirmText="SAIR"
        cancelText="Cancelar"
        loading={saindoConta}
        onConfirm={confirmarLogout}
        onCancel={fecharModalLogout}
      />

      <FeedbackModal
        visible={feedbackModal.visible}
        variant={feedbackModal.variant}
        title={feedbackModal.title}
        message={feedbackModal.message}
        confirmText={feedbackModal.confirmText}
        cancelText={feedbackModal.cancelText}
        loading={feedbackModal.loading}
        onConfirm={handleFeedbackConfirm}
        onCancel={feedbackModal.cancelText ? closeFeedback : undefined}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: tokens.surfaces.canvas,
  },
  headerBar: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: tokens.borders.subtle,
    backgroundColor: tokens.surfaces.canvas,
  },
  headerInner: {
    width: "100%",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  userTap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: tokens.surfaces.surface2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  userTexts: {
    flex: 1,
    minWidth: 0,
  },
  scrollContent: {
    flexGrow: 1,
    width: "100%",
    alignSelf: "center",
  },
  utilityCard: {
    borderWidth: 1,
  },
  utilityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  utilityIconBox: {
    width: 42,
    height: 42,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  utilityTexts: {
    flex: 1,
    minWidth: 0,
  },
  matchCard: {
    borderWidth: 1,
  },
  matchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  matchTexts: {
    flex: 1,
    minWidth: 0,
  },
  matchDesc: {
    marginTop: 3,
    lineHeight: 17,
  },
  matchPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: tokens.radius.md,
    borderWidth: 1.4,
    flexShrink: 0,
  },
});
