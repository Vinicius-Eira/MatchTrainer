import React, { useEffect, useMemo, useState } from "react";
import { Image, RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Chip } from "../../../../components/ui/chip";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { ProBadge } from "../../../../components/ui/pro-badge";
import { Text } from "../../../../components/ui/text";
import { type FeatureKey } from "../../../../contexts/entitlements-context";
import { horarioHabitual, insightDoDia, resumirHabito } from "../../../../domain/training-engine/habito";
import { proximoTreinoDoRodizio, sequenciaDoRodizio } from "../../../../domain/training-engine/rodizio";
import { agendarHorarioHabitual, agendarMetaEmRisco } from "../../../../services/notificacoes/lembretes-locais";
import { useSessaoAtiva } from "../../../../services/treino/sessao-ativa";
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
  const { horizontalPadding, contentMaxWidth, insets } = useResponsive();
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
  const abrirNovoTreino = () => navigation.navigate("WorkoutCreator", { isAutonomous: true });
  const abrirBioimpedancia = () => {
    if (bioBloqueada) { showProBloqueado(); return; }
    navigation.navigate("Bioimpedancia", { autonomo: true });
  };

  const larguraConteudo = Math.min(contentMaxWidth, 640);
  const sequencia = resumo.sequenciaSemanas;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={{ paddingTop: Math.max(insets.top, 12) + 4, paddingHorizontal: horizontalPadding }}>
        <View style={{ width: "100%", maxWidth: larguraConteudo, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: tokens.spacing.md }}>
          <TouchableOpacity
            style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: tokens.spacing.md }}
            activeOpacity={0.8}
            onPress={() => (emAba ? navigation.navigate("AutonomoPerfil") : irParaMeuPerfil())}
          >
            {aluno.foto_url && !imgErroAluno ? (
              <Image source={{ uri: aluno.foto_url }} style={{ width: 40, height: 40, borderRadius: 20 }} onError={() => setImgErroAluno(true)} />
            ) : (
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tokens.surfaces.surface2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: tokens.borders.default }}>
                <Ionicons name="person" size={18} color={tokens.text.muted} />
              </View>
            )}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="title" tone="primary" numberOfLines={1}>
                Olá, {aluno.nome?.split(" ")[0] || "atleta"}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {dataCurta(new Date())}
              </Text>
            </View>
          </TouchableOpacity>

          <Chip
            label={sequencia > 0 ? `${sequencia} ${sequencia === 1 ? "semana" : "semanas"}` : "Sequência 0"}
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
        contentContainerStyle={{
          flexGrow: 1,
          width: "100%",
          maxWidth: larguraConteudo + horizontalPadding * 2,
          alignSelf: "center",
          paddingHorizontal: horizontalPadding,
          paddingTop: tokens.spacing.lg,
          paddingBottom: emAba ? tabClearance.contentPaddingBottom : Math.max(insets.bottom, 16) + tokens.spacing.xxl,
          gap: tokens.spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={tokens.brand.primary} />}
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

        <TouchableOpacity
          style={[styles.autonomoFeatureCard, { paddingVertical: 13, marginBottom: 0 }, bioBloqueada && styles.autonomoFeatureCardLocked]}
          activeOpacity={0.85}
          onPress={abrirBioimpedancia}
        >
          <LinearGradient colors={["rgba(255, 107, 0, 0.1)", "transparent"]} style={styles.absoluteFill} />
          <View style={styles.autonomoFeatureIconBox}>
            <Ionicons name="body-outline" size={20} color={tokens.brand.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0, marginLeft: 12, marginRight: 8 }}>
            <Text style={styles.autonomoFeatureTitle} numberOfLines={1}>Bioimpedância com IA</Text>
            <Text style={styles.autonomoFeatureDesc} numberOfLines={1}>Leitura de laudos e histórico</Text>
          </View>
          {bioBloqueada ? <ProBadge tier="pro" compact /> : <Ionicons name="chevron-forward" size={18} color={tokens.brand.primary} />}
        </TouchableOpacity>

        <TouchableOpacity style={[styles.autonomoBannerMatch, { marginBottom: 0 }]} activeOpacity={0.85} onPress={mudarParaMatch}>
          <LinearGradient colors={["rgba(255, 107, 0, 0.14)", "transparent"]} style={styles.absoluteFill} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.autonomoBannerTitle}>
              {aguardandoMatch ? "Suas preferências de Match estão salvas" : "Quer acompanhamento profissional?"}
            </Text>
            <Text style={styles.autonomoBannerDesc}>
              {aguardandoMatch
                ? "Continue treinando por aqui e volte à busca de personal quando quiser."
                : "Encontre o personal ideal para o seu objetivo via Match."}
            </Text>
          </View>
          <View style={styles.autonomoBannerBtn}>
            <Text style={styles.autonomoBannerBtnText}>{aguardandoMatch ? "BUSCAR" : "ENCONTRAR"}</Text>
            <Ionicons name="arrow-forward" size={14} color={tokens.brand.primary} />
          </View>
        </TouchableOpacity>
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
