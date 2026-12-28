import React from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { theme } from "../../../theme/theme";
import { getSafeTopPadding, useTabBarClearance } from "../../../utils/responsive";
import { MatchAnalysisModal } from "@/src/components/feed/match-analysis-modal";
import { MatchCard } from "@/src/components/feed/match-card";
import { MatchEmptyState } from "@/src/components/feed/match-empty-state";
import { ModalScroll } from "../../../components/ui/modal-scroll";
import { Text } from "../../../components/ui/text";
import { styles } from "./styles";
import { RAIO_PRESETS, useFeedPersonal } from "./use-feed-personal";
import { FeedbackModal } from "../../../components/ui/feedback-modal";

const FALLBACK_AVATAR = "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=600";

export function FeedPersonal({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const tabClearance = useTabBarClearance(true);
  const { state, actions } = useFeedPersonal(navigation);

  const abrirRaioX = () => navigation.navigate("RaioXTreino");

  if (state.loading) {
    return (
      <View style={styles.centerContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const totalMatches = state.personalsExibidos.length;
  const currentItem = state.personalsExibidos[state.currentIndex] || null;
  const hasNext = state.currentIndex < totalMatches - 1;
  const hasPrev = state.currentIndex > 0;
  const nomeProposta = state.dadosNovaProposta?.personals?.nome?.split(" ")[0] || "O treinador";

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <StatusBar style="light" />
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <View style={[styles.headerFeed, { paddingTop: getSafeTopPadding(insets.top, 12) }]}>
        <View style={styles.logoWrap}>
          <Text
            style={styles.headerTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            MATCH<Text style={styles.headerTitleAccent}>TRAINER</Text>
          </Text>
        </View>

        <TouchableOpacity style={styles.btnHeaderPrefs} onPress={abrirRaioX} activeOpacity={0.8}>
          <Ionicons name="options-outline" size={15} color={theme.colors.primary} />
          <Text style={styles.btnHeaderPrefsText} numberOfLines={1}>
            Raio-X
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabClearance.contentPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={state.refreshing}
            onRefresh={actions.onRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {!state.isAlunoConsultoria ? (
          <View style={styles.radarContainer}>
            <View style={styles.radarHeader}>
              <View style={styles.radarTitleRow}>
                <MaterialCommunityIcons name="radar" size={18} color={theme.colors.primary} />
                <Text style={styles.radarTitle}>Radar Presencial</Text>
              </View>
              <View style={styles.radarBadge}>
                {state.buscandoRadar ? (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                ) : null}
                <Text style={styles.radarBadgeText}>Até {state.distanciaMaxima} km</Text>
              </View>
            </View>
            <Slider
              style={{ width: "100%", height: 34 }}
              minimumValue={5}
              maximumValue={150}
              step={5}
              minimumTrackTintColor={theme.colors.primary}
              maximumTrackTintColor="#242432"
              thumbTintColor={theme.colors.primary}
              value={state.distanciaMaxima}
              onValueChange={actions.handleSliderChange}
            />
            <View style={styles.radarPresetsRow}>
              {RAIO_PRESETS.map((km) => {
                const ativo = state.distanciaMaxima === km;
                return (
                  <TouchableOpacity
                    key={km}
                    style={[styles.radarPresetChip, ativo && styles.radarPresetChipActive]}
                    onPress={() => actions.selecionarPreset(km)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.radarPresetText, ativo && styles.radarPresetTextActive]} numberOfLines={1} adjustsFontSizeToFit>
                      {km} km
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {currentItem ? (
          <>
            <View style={styles.topProgressWrap}>
              <View style={styles.topProgressHeader}>
                <View style={styles.topProgressLeft}>
                  <Text style={styles.topProgressTitle}>
                    {totalMatches === 1
                      ? "Especialista Recomendado"
                      : `Top ${totalMatches} Especialistas para Você`}
                  </Text>
                </View>
                <Text style={styles.topProgressCounter}>
                  {state.currentIndex + 1} DE {totalMatches}
                </Text>
              </View>

              <View style={styles.topSegmentsRow}>
                {state.personalsExibidos.map((p, idx) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.topSegmentTrack, idx === state.currentIndex && styles.topSegmentActive]}
                    onPress={() => actions.goToIndex(idx)}
                    activeOpacity={0.75}
                  />
                ))}
              </View>
            </View>

            <MatchCard
              item={currentItem}
              index={state.currentIndex}
              total={totalMatches}
              hasPrev={hasPrev}
              hasNext={hasNext}
              onPrev={actions.prevPersonal}
              onNext={actions.nextPersonal}
              onAbrirAnalise={actions.abrirDetalhesMatch}
              onVerPerfil={actions.verPerfilCompleto}
            />
          </>
        ) : (
          <MatchEmptyState
            isAlunoConsultoria={state.isAlunoConsultoria}
            distanciaMaxima={state.distanciaMaxima}
            proximoRaio={state.proximoRaio}
            onExpandirRadar={() => state.proximoRaio && actions.selecionarPreset(state.proximoRaio)}
            onAjustarPreferencias={abrirRaioX}
            onTreinarSozinho={actions.continuarAutonomoEnquantoBusca}
          />
        )}

        {state.sugereExpandirRadar && totalMatches > 0 && state.proximoRaio ? (
          <View style={styles.expandBanner}>
            <View style={styles.expandBannerRow}>
              <MaterialCommunityIcons name="radar" size={18} color={theme.colors.primary} />
              <Text style={styles.expandBannerText}>
                {totalMatches === 1
                  ? "Apenas 1 especialista encontrado no raio atual."
                  : `Apenas ${totalMatches} especialistas encontrados no raio atual.`}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.expandBannerBtn}
              onPress={() => actions.selecionarPreset(state.proximoRaio!)}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="map-marker-radius" size={17} color={theme.colors.primary} />
              <Text style={styles.expandBannerBtnText}>
                Expandir para {state.proximoRaio} km
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {currentItem ? (
          <TouchableOpacity style={styles.btnTreinarSozinho} onPress={actions.treinarSozinho} activeOpacity={0.8}>
            <MaterialCommunityIcons name="arm-flex" size={16} color="#00E676" />
            <Text style={styles.btnTreinarSozinhoText}>Prefiro treinar por conta própria</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      <MatchAnalysisModal
        visible={state.modalVisible}
        personal={state.matchSelecionado}
        onClose={actions.fecharDetalhesMatch}
        onVerPerfil={actions.verPerfilCompleto}
      />

      <Modal
        visible={Boolean(state.modalNovaPropostaVisivel)}
        transparent
        animationType="slide"
        onRequestClose={actions.fecharModalNovaProposta}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.propostaCard}>
            <ModalScroll centered>
              <View style={styles.propostaAvatarBox}>
                <Image
                  source={{ uri: state.dadosNovaProposta?.personals?.foto_url || FALLBACK_AVATAR }}
                  style={{ width: "100%", height: "100%" }}
                />
              </View>

              <Ionicons name="mail-unread" size={28} color={theme.colors.primary} style={{ marginBottom: 8 }} />
              <Text style={styles.propostaTitle}>Você recebeu uma proposta!</Text>
              <Text style={styles.propostaDesc}>
                {nomeProposta} enviou as condições do acompanhamento. Revise os termos ou converse no chat antes de
                assinar.
              </Text>

              <View style={styles.propostaBtns}>
                <TouchableOpacity style={styles.btnPropostaGreen} onPress={actions.irParaProposta} activeOpacity={0.85}>
                  <Text style={styles.btnPropostaGreenText}>Ver Proposta Completa</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnActionOutlined}
                  onPress={actions.irParaChatNovaProposta}
                  activeOpacity={0.85}
                >
                  <Text style={styles.btnActionTextNeon}>Conversar no Chat</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnPropostaGhost}
                  onPress={actions.fecharModalNovaProposta}
                  activeOpacity={0.7}
                >
                  <Text style={styles.btnPropostaGhostText}>Decidir Depois</Text>
                </TouchableOpacity>
              </View>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <FeedbackModal
        visible={state.modalLogoutVisivel}
        variant="danger"
        title="Sair da Conta"
        message="Deseja desconectar sua conta deste dispositivo?"
        confirmText="SAIR"
        cancelText="Cancelar"
        loading={state.saindoConta}
        onConfirm={actions.confirmarLogout}
        onCancel={actions.fecharModalLogout}
      />

      <FeedbackModal
        visible={state.feedbackModal.visible}
        variant={state.feedbackModal.variant}
        title={state.feedbackModal.title}
        message={state.feedbackModal.message}
        confirmText="Entendi"
        onConfirm={actions.fecharFeedback}
      />
    </SafeAreaView>
  );
}