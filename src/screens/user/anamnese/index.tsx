import React from "react";
import { ActivityIndicator, RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../../../components/ui/text";
import { theme } from "../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../utils/responsive";
import { styles } from "./styles";
import { useAnamnese } from "./use-anamnese";

export function Anamnese({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const {
    loading,
    refreshing,
    onRefresh,
    temPendente,
    pendente,
    historico,
    abrirQuestionario,
    voltar,
  } = useAnamnese(navigation);

  const ultimoRespondido = historico.length > 0 ? historico[0] : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 12) }]}>
        <TouchableOpacity
          style={styles.btnVoltar}
          onPress={voltar}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            Anamnese & <Text style={styles.headerTitleAccent}>Check-in</Text>
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Carregando check-ins...</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
          }
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
          ]}
        >
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Status Atual</Text>
            </View>

            {temPendente && pendente ? (
              <View style={styles.pendingCard}>
                <View style={styles.pendingTopRow}>
                  <View style={styles.pendingIconBox}>
                    <MaterialCommunityIcons
                      name="clipboard-text-outline"
                      size={22}
                      color={theme.colors.primary}
                    />
                  </View>
                  <View style={styles.pendingTitleCol}>
                    <Text style={styles.pendingKicker}>AÇÃO NECESSÁRIA</Text>
                    <Text style={styles.pendingTitle} numberOfLines={2}>
                      {pendente.titulo}
                    </Text>
                  </View>
                  <View style={styles.badgeNew}>
                    <Text style={styles.badgeNewText}>PENDENTE</Text>
                  </View>
                </View>

                <Text style={styles.pendingDesc}>{pendente.descricao}</Text>

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Perguntas</Text>
                    <Text style={styles.metaValue}>
                      {pendente.qtdPerguntas} {pendente.qtdPerguntas === 1 ? "pergunta" : "perguntas"}
                    </Text>
                  </View>
                  <View style={styles.metaDivider} />
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>Enviado em</Text>
                    <Text style={styles.metaValue}>{pendente.dataEnvio}</Text>
                  </View>
                </View>

                {pendente.qtdPerguntas > 0 ? (
                  <View style={styles.progressWrap}>
                    <View style={styles.progressHeaderRow}>
                      <Text style={styles.progressLabel}>Progresso preenchido</Text>
                      <Text style={styles.progressPct}>
                        {pendente.respondidas}/{pendente.qtdPerguntas} · {pendente.progresso}%
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pendente.progresso}%` }]} />
                    </View>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={styles.btnRespond}
                  activeOpacity={0.82}
                  onPress={() => abrirQuestionario(pendente.id, pendente.titulo)}
                >
                  <Text
                    style={styles.btnRespondText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    Responder Agora
                  </Text>
                  <Ionicons name="arrow-forward" size={17} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.upToDateCard}>
                <View style={styles.upToDateIconRing}>
                  <Ionicons name="checkmark-done" size={32} color={theme.colors.success} />
                </View>
                <Text style={styles.upToDateKicker}>CHECK-IN CONCLUÍDO</Text>
                <Text style={styles.upToDateTitle}>Tudo em dia!</Text>
                <Text style={styles.upToDateDesc}>
                  Você não possui nenhuma anamnese pendente no momento. Foque nos seus treinos e evolução!
                </Text>
                {ultimoRespondido ? (
                  <View style={styles.upToDateBadge}>
                    <Ionicons name="checkmark-circle" size={14} color={theme.colors.success} />
                    <Text style={styles.upToDateBadgeText} numberOfLines={1}>
                      Última anamnese · {ultimoRespondido.progresso}% respondida
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {historico.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Histórico de Respostas</Text>
                <View style={styles.sectionCountPill}>
                  <Text style={styles.sectionCountText}>
                    {historico.length} {historico.length === 1 ? "registro" : "registros"}
                  </Text>
                </View>
              </View>

              <View style={styles.historyList}>
                {historico.map((item) => (
                  <View key={item.id} style={styles.historyCard}>
                    <View style={styles.historyTopRow}>
                      <View style={styles.historyIconBox}>
                        <Ionicons name="document-text-outline" size={20} color={theme.colors.success} />
                      </View>
                      <View style={styles.historyInfo}>
                        <Text style={styles.historyName} numberOfLines={2}>
                          {item.titulo}
                        </Text>
                        <Text style={styles.historyDate}>Respondido em {item.dataResposta}</Text>
                      </View>
                    </View>

                    <View style={styles.historyBottomRow}>
                      <Text style={styles.historyMetaText}>
                        {item.qtdPerguntas > 0
                          ? `${item.respondidas}/${item.qtdPerguntas} perguntas`
                          : "Formulário enviado"}
                      </Text>
                      <View style={styles.historyStatusBadge}>
                        <Ionicons name="checkmark-circle" size={13} color={theme.colors.success} />
                        <Text style={styles.historyStatusText}>
                          {item.progresso}% · {item.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
