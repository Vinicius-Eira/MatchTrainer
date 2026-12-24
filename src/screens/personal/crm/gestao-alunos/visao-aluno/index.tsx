import React, { ComponentRef, useRef } from "react";
import { Feather, Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../../../components/ui/text";
import { FeedbackModal } from "../../../../../components/ui/feedback-modal";
import { theme } from "../../../../../theme/theme";
import { styles } from "./styles";
import { useVisaoAluno } from "./use-visao-aluno";

import { TabTreinosEvolucao } from "./components/tab-treinos-evolucao";
import { TabVisaoGeral } from "./components/tab-visao-geral";

const RadarAlertaBanner = ({ mensagem }: { mensagem: string }) => {
  return (
    <View style={{ backgroundColor: 'rgba(255, 59, 48, 0.1)', borderWidth: 1, borderColor: 'rgba(255, 59, 48, 0.3)', marginHorizontal: 16, marginTop: 16, padding: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center' }}>
      <Ionicons name="warning" size={24} color="#FF3B30" />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700' }}>Alerta de Saúde e Execução</Text>
        <Text style={{ color: '#FF3B30', fontSize: 11, marginTop: 2 }}>{mensagem}</Text>
      </View>
    </View>
  );
};

export function VisaoAluno({ route, navigation }: any) {
  const v = useVisaoAluno(route, navigation); 
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const posicaoScroll = useRef(0);

  const rolarConteudo = (distancia: number) => {
    scrollRef.current?.scrollTo({ y: posicaoScroll.current + distancia, animated: true });
  };

  const abrirWhatsAppAluno = () => {
    const numLimpo = String(v.aluno?.telefone || "").replace(/\D/g, "");
    if (!numLimpo) {
      v.abrirFeedback({
        variant: "warning",
        kicker: "WHATSAPP",
        title: "Número não cadastrado",
        message: "Este aluno ainda não possui um número de WhatsApp cadastrado.",
        confirmText: "Entendi",
      });
      return;
    }
    const numero = numLimpo.startsWith("55") && numLimpo.length >= 12 ? numLimpo : `55${numLimpo}`;
    const primeiroNome = v.aluno?.nome?.split(" ")[0] || "";
    const textoCodificado = encodeURIComponent(primeiroNome ? `Olá ${primeiroNome}! Tudo bem?` : "Olá! Tudo bem?");
    const urlApp = `whatsapp://send?phone=${numero}&text=${textoCodificado}`;
    const urlWeb = `https://wa.me/${numero}?text=${textoCodificado}`;
    Linking.openURL(urlApp)
      .catch(() => Linking.openURL(urlWeb))
      .catch(() =>
        v.abrirFeedback({
          variant: "danger",
          kicker: "WHATSAPP",
          title: "WhatsApp indisponível",
          message: "Não foi possível abrir o WhatsApp neste dispositivo.",
          confirmText: "Entendi",
        })
      );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" {...({ translucent: true } as any)} />

      <BlurView intensity={Platform.OS === "ios" ? 70 : 100} tint="dark" experimentalBlurMethod="dimezisBlurView" style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.7}>
          <Feather name="chevron-left" size={26} color={theme.colors.text} />
        </TouchableOpacity>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.headerTitle}>Ficha do Aluno</Text>
        <View style={{ width: 44 }} />
      </BlurView>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" enabled={Platform.OS === "android"}>
      <ScrollView 
        ref={scrollRef}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(event) => {
          posicaoScroll.current = event.nativeEvent.contentOffset.y;
        }}
        contentContainerStyle={[styles.scrollContent, v.activeTab === "treinos" && { paddingBottom: 60 }]} 
        showsVerticalScrollIndicator={false} 
        refreshControl={<RefreshControl refreshing={v.refreshing} onRefresh={v.onRefresh} tintColor="#FF6B00" />}
      >
        {v.alunoSolicitouSaida && v.status === "aluno_ativo" && (
          <View style={styles.bannerDesistencia}>
            <Ionicons name="warning" size={24} color={theme.colors.backgroundPure} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.bannerDesistenciaTitle}>Solicitação de Desligamento</Text>
              <Text style={styles.bannerDesistenciaText}>Este aluno solicitou o fim da consultoria. Confirme o encerramento no final da tela.</Text>
            </View>
          </View>
        )}

        <View style={styles.heroSection}>
          <LinearGradient colors={["rgba(255,107,0,0.15)", theme.colors.background]} style={styles.heroGradient} />

          <View style={styles.avatarWrapper}>
            <View style={styles.avatarGlow} />
            {v.fotoValida ? (
              <Image source={{ uri: v.fotoValida }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A1A1A' }]}>
                <Ionicons name="person" size={55} color="#555" />
              </View>
            )}

            {v.status === "aluno_ativo" && <View style={styles.onlineBadge}><View style={styles.onlineBadgeInner} /></View>}
            {v.status === "inativo" && (
              <View style={[styles.onlineBadge, { backgroundColor: theme.colors.background, borderColor: theme.colors.textMuted }]}>
                <Ionicons name="archive" size={14} color={theme.colors.textMuted} />
              </View>
            )}
          </View>

          <Text style={styles.studentName}>{v.aluno.nome}</Text>
          <Text style={styles.studentGoal}>Foco: {v.objetivoFinal}</Text>

          <View style={styles.quickInfoRow}>
            <View style={styles.quickInfoPill}>
              <Ionicons name="location" size={14} color={theme.colors.primary} />
              <Text style={styles.quickInfoText} numberOfLines={1} ellipsizeMode="tail">
                {v.localizacaoFormatada}
              </Text>
            </View>

            <TouchableOpacity onPress={abrirWhatsAppAluno} style={[styles.quickInfoPill, { borderColor: theme.colors.whatsapp }]}>
              <Ionicons name="logo-whatsapp" size={14} color={theme.colors.whatsapp} />
              <Text style={[styles.quickInfoText, { color: theme.colors.whatsapp }]} numberOfLines={1} ellipsizeMode="tail">{v.aluno.telefone || "Sem número"}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {v.isFetchingData ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
          </View>
        ) : (
          <>
            {v.status === "aluno_ativo" && (
              <View style={styles.tabContainer}>
                <TouchableOpacity style={[styles.tabBtn, v.activeTab === "visao_geral" && styles.tabBtnActive]} onPress={() => v.setActiveTab("visao_geral")}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.tabText, v.activeTab === "visao_geral" && styles.tabTextActive]}>Visão Geral</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.tabBtn, v.activeTab === "treinos" && styles.tabBtnActive]} onPress={() => v.setActiveTab("treinos")}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.tabText, v.activeTab === "treinos" && styles.tabTextActive]}>Treinos & Evolução</Text>
                </TouchableOpacity>
              </View>
            )}

            {v.activeTab === "visao_geral" || v.status !== "aluno_ativo" ? (
              <TabVisaoGeral {...v} navigation={navigation} />
            ) : (
              <TabTreinosEvolucao 
                aluno={v.aluno} 
                conexaoId={v.conexaoId}
                navigation={navigation} 
                mostrarAjudaAdesao={v.mostrarAjudaAdesao}
                streak={v.streak}
                adesao={v.adesao}
                ultimosLogs={v.ultimosLogs}
                rolarConteudo={rolarConteudo}
              />
            )}
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>

      {v.status !== "inativo" && v.activeTab === "visao_geral" && (
        <View style={styles.floatingActionBar}>
          {["aguardando_assinatura", "aguardando_aluno", "proposta_enviada"].includes(v.status) ? (
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.btnChatOutline} onPress={v.abrirChat} activeOpacity={0.8}>
                <Ionicons name="chatbubbles-outline" size={17} color={theme.colors.primary} />
                <Text style={styles.btnChatOutlineText} numberOfLines={1} adjustsFontSizeToFit>
                  Falar no Chat
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnWaiting}
                onPress={v.mostrarAguardandoAssinatura}
                activeOpacity={0.8}
              >
                <Ionicons name="time-outline" size={16} color="#9CA3AF" />
                <Text style={styles.btnWaitingText} numberOfLines={1} adjustsFontSizeToFit>
                  Aguardando
                </Text>
              </TouchableOpacity>
            </View>
          ) : ["pendente", "aguardando_personal", "lead", "em_contato"].includes(v.status) ? (
            <View style={styles.actionRow}>
              {(v.status === "pendente" || v.status === "aguardando_personal") && (
                <TouchableOpacity
                  style={styles.btnDecline}
                  onPress={() => v.atualizarStatusBasico("recusado")}
                  disabled={v.loading}
                  activeOpacity={0.8}
                >
                  <Feather name="x" size={20} color={theme.colors.danger} />
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.btnChat} onPress={v.abrirChat} activeOpacity={0.85}>
                <Ionicons name="chatbubbles" size={18} color={theme.colors.primary} />
                <Text style={styles.btnChatText} numberOfLines={1} adjustsFontSizeToFit>
                  {v.status === "pendente" || v.status === "aguardando_personal"
                    ? "Entrar na Conversa"
                    : "Responder Aluno"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.btnChat} onPress={v.abrirChat} activeOpacity={0.85}>
              <Ionicons name="chatbubbles" size={18} color={theme.colors.primary} />
              <Text style={styles.btnChatText} numberOfLines={1}>
                Abrir Conversa
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <FeedbackModal
        visible={v.feedbackModal.visible}
        variant={v.feedbackModal.variant}
        kicker={v.feedbackModal.kicker}
        title={v.feedbackModal.title}
        message={v.feedbackModal.message}
        confirmText={v.feedbackModal.confirmText}
        cancelText={v.feedbackModal.cancelText}
        loading={v.loading}
        onConfirm={v.handleConfirmarFeedback}
        onCancel={v.feedbackModal.cancelText ? v.fecharFeedback : undefined}
      />
    </View>
  );
}