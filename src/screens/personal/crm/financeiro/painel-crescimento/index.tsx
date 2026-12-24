import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../../../components/ui/text";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { FeedbackModal } from "../../../../../components/ui/feedback-modal";
import { UpgradeModal, type UpgradeTier } from "../../../../../components/ui/upgrade-modal";
import { useEntitlementsView } from "../../../../../components/planos/entitlements-view";
import {
  BACK_BUTTON_HIT_SLOP,
  BACK_ICON_SIZE,
  getSafeBottomPadding,
  getSafeTopPadding,
} from "../../../../../utils/responsive";
import { AbaAquisicaoIA } from "./aquisicao-ia";
import { ModalEstudioMarca } from "./estudio-marca";
import {
  GuiaRapidoModal,
  hasSeenMatchBusinessGuide,
  markMatchBusinessGuideSeen,
} from "./guia-rapido-modal";
import { Marca } from "./marca";
import { NegocioCaixa } from "./negocio-caixa";
import { Painel } from "./painel";
import { ModalEstrategistaIA } from "./estrategista-ia";
import { styles } from "./styles";
import { AbaBusiness, usePainelCrescimento } from "./use-painel-crescimento";

const ABAS: { id: AbaBusiness; label: string; icon: any }[] = [
  { id: "negocio", label: "Negócio", icon: "analytics-outline" },
  { id: "marca", label: "Marca", icon: "ribbon-outline" },
  { id: "aquisicao", label: "Aquisição", icon: "rocket-outline" },
];

export function PainelCrescimento({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { hasFeature, isPaidPlan, planState, limiteAlunosAtingido, mensagemLimiteAlunos } = useEntitlementsView();
  const [estudioVisivel, setEstudioVisivel] = useState(false);
  const [estrategistaVisivel, setEstrategistaVisivel] = useState(false);
  const [guiaVisivel, setGuiaVisivel] = useState(false);
  const guiaChecadoRef = useRef(false);
  const [upgradeModal, setUpgradeModal] = useState<{
    visible: boolean;
    tier: UpgradeTier;
    title: string;
    description: string;
    origin: string;
  }>({ visible: false, tier: "elite", title: "", description: "", origin: "matchbusiness" });

  const cardSemAssinatura = isPaidPlan || planState === "admin_livre";
  const podeEstrategista = hasFeature("estrategista_ia");

  const handleNovoConvite = () => {
    if (limiteAlunosAtingido) {
      setUpgradeModal({
        visible: true,
        tier: "pro",
        title: "Limite de Vagas Atingido",
        description: mensagemLimiteAlunos,
        origin: "matchbusiness_convite",
      });
      return;
    }
    navigation.navigate("AdicionarAluno");
  };

  const {
    personalUserId,
    abaAtiva,
    setAbaAtiva,
    loading,
    refreshing,
    kpis,
    onRefresh,
    modalMetaVisivel,
    setModalMetaVisivel,
    abrirModalMeta,
    novaMetaValor,
    handleAlterarMetaInput,
    salvandoMeta,
    salvarNovaMeta,
    modalInfoVisivel,
    setModalInfoVisivel,
    infoDados,
    abrirInfo,
    feedback,
    fecharFeedback,
    carteira,
    alunosEmRisco,
    alunosQuentes,
    handleAcaoChecklistMarca,
    executarAcaoInsight,
    insightAtual,
    metricas,
  } = usePainelCrescimento(navigation, { onNovoConvite: handleNovoConvite });

  useEffect(() => {
    if (loading || guiaChecadoRef.current) return;
    guiaChecadoRef.current = true;
    hasSeenMatchBusinessGuide(personalUserId)
      .then((seen) => {
        if (!seen) setGuiaVisivel(true);
      })
      .catch(() => {});
  }, [loading, personalUserId]);

  const fecharGuia = () => {
    setGuiaVisivel(false);
    void markMatchBusinessGuideSeen(personalUserId);
  };

  const handleRemoverAssinaturaCard = () => {
    setEstudioVisivel(false);
    setTimeout(() => {
      setUpgradeModal({
        visible: true,
        tier: "pro",
        title: "Card 100% com a Sua Marca",
        description:
          "No plano Personal Pro ou Elite o card sai sem a assinatura do MatchTrainer e com a cor da sua vitrine.",
        origin: "matchbusiness_estudio",
      });
    }, 350);
  };

  const handleAbrirEstrategistaIA = () => {
    if (!podeEstrategista) {
      setUpgradeModal({
        visible: true,
        tier: "elite",
        title: "Estrategista MatchBusiness IA",
        description:
          "Receba planos semanais de crescimento, metas e scripts prontos de vendas com IA no plano Personal Elite (R$ 79,90/mês).",
        origin: "matchbusiness_estrategista",
      });
      return;
    }
    setEstrategistaVisivel(true);
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <StatusBar style="light" />
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <BlurView
        intensity={Platform.OS === "ios" ? 80 : 100}
        tint="dark"
        style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 }}>
          <TouchableOpacity
            style={styles.btnVoltar}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            hitSlop={BACK_BUTTON_HIT_SLOP}
          >
            <Ionicons name="chevron-back" size={BACK_ICON_SIZE} color="#FFF" style={{ marginLeft: -1 }} />
          </TouchableOpacity>
          <View style={{ marginLeft: 10, flex: 1, minWidth: 0 }}>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              Central de Marca & Escala
            </Text>
            <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              MatchBusiness
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.btnComoFunciona}
          onPress={() => setGuiaVisivel(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="help-circle-outline" size={16} color="#FF6B00" />
          <Text
            style={styles.btnComoFuncionaText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Como funciona
          </Text>
        </TouchableOpacity>
      </BlurView>

      <View style={styles.tabsWrapper}>
        {ABAS.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <TouchableOpacity
              key={aba.id}
              style={[styles.tabItem, ativa && styles.tabItemAtiva]}
              onPress={() => setAbaAtiva(aba.id)}
              activeOpacity={0.8}
            >
              <Ionicons name={aba.icon} size={15} color={ativa ? "#FF6B00" : "#777"} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.tabLabel, ativa && styles.tabLabelAtiva]}>{aba.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: getSafeBottomPadding(insets.bottom, 64) },
          ]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B00" />}
        >
          {abaAtiva === "negocio" && (
            <NegocioCaixa
              kpis={kpis}
              metricas={metricas}
              insightAtual={insightAtual}
              alunosRisco={alunosEmRisco}
              limiteAlunosAtingido={limiteAlunosAtingido}
              onExecutarInsight={executarAcaoInsight}
              onAbrirModalMeta={abrirModalMeta}
              onAbrirInfo={abrirInfo}
              onAbrirAbaMarca={() => setAbaAtiva("marca")}
              onNovoConvite={handleNovoConvite}
              navigation={navigation}
            />
          )}

          {abaAtiva === "marca" && (
            <Marca
              kpis={kpis}
              carteira={carteira}
              alunosQuentes={alunosQuentes}
              onAcaoChecklist={handleAcaoChecklistMarca}
              onAbrirEstudio={() => setEstudioVisivel(true)}
              navigation={navigation}
            />
          )}

          {abaAtiva === "aquisicao" && (
            <AbaAquisicaoIA
              kpis={kpis}
              onAbrirInfo={abrirInfo}
              onAbrirEstrategistaIA={handleAbrirEstrategistaIA}
              onNovoConvite={handleNovoConvite}
              limiteAlunosAtingido={limiteAlunosAtingido}
              estrategistaBloqueado={!podeEstrategista}
              carteira={carteira}
              alunosRisco={alunosEmRisco}
              navigation={navigation}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Painel
        modalInfoVisivel={modalInfoVisivel}
        setModalInfoVisivel={setModalInfoVisivel}
        infoDados={infoDados}
        modalMetaVisivel={modalMetaVisivel}
        setModalMetaVisivel={setModalMetaVisivel}
        novaMetaValor={novaMetaValor}
        onChangeMeta={handleAlterarMetaInput}
        salvandoMeta={salvandoMeta}
        onSalvarMeta={salvarNovaMeta}
      />

      <ModalEstudioMarca
        visible={estudioVisivel}
        onClose={() => setEstudioVisivel(false)}
        kpis={kpis}
        carteira={carteira}
        cardSemAssinatura={cardSemAssinatura}
        onRemoverAssinatura={handleRemoverAssinaturaCard}
      />
      <ModalEstrategistaIA
        visible={estrategistaVisivel}
        onClose={() => setEstrategistaVisivel(false)}
      />

      <UpgradeModal
        visible={upgradeModal.visible}
        tier={upgradeModal.tier}
        title={upgradeModal.title}
        description={upgradeModal.description}
        origin={upgradeModal.origin}
        onClose={() => setUpgradeModal((prev) => ({ ...prev, visible: false }))}
      />

      <FeedbackModal
        visible={feedback.visible}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onConfirm={fecharFeedback}
      />

      <GuiaRapidoModal visible={guiaVisivel} onClose={fecharGuia} />
    </SafeAreaView>
  );
}