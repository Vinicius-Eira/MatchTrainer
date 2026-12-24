import React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../../../components/ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Botao } from "../../../../../components/ui/botao";
import { BotaoVoltar } from "../../../../../components/ui/botao-voltar";
import { UpgradeModal } from "../../../../../components/ui/upgrade-modal";
import { theme } from "../../../../../theme/theme";
import { BACK_BUTTON_SIZE } from "../../../../../utils/responsive";
import { formatarValorBR, isoParaBR } from "./bio-helpers";
import { BioDetalheModal } from "./components/bio-detalhe-modal";
import { BioFormView } from "./components/bio-form-view";
import { BioModals } from "./components/modal";
import { styles } from "./styles";
import { useBioimpedancia } from "./use-bioimpedancia";

export function Bioimpedancia({ route, navigation }: any) {
  const v = useBioimpedancia(route, navigation);
  const ultima = v.ultimaMedicao;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <BotaoVoltar
          onPress={v.voltar}
          accessibilityLabel={v.modoTela === "formulario" ? "Voltar ao resumo" : "Voltar"}
        />
        <View style={styles.headerCenter}>
          <Text style={styles.headerKicker} numberOfLines={1}>
            BIOIMPEDÂNCIA
          </Text>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            {v.modoTela === "formulario"
              ? v.revisaoIA.ativa
                ? "Revisão da Leitura IA"
                : "Preencher Bioimpedância"
              : "Avaliação Corporal"}
          </Text>
        </View>
        <View style={{ width: BACK_BUTTON_SIZE }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { flexGrow: 1 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {v.modoTela === "formulario" ? (
            <BioFormView v={v} />
          ) : (
            <>
              <View style={styles.summaryCard}>
                <View style={styles.summaryHeaderRow}>
                  <View style={styles.sectionIconBox}>
                    <Ionicons name="body-outline" size={18} color={theme.colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.summaryKicker}>ÚLTIMA MEDIÇÃO</Text>
                    <Text style={styles.summaryDate}>
                      {ultima ? isoParaBR(ultima.data_registro) : "Nenhuma medição ainda"}
                    </Text>
                  </View>
                  {ultima ? (
                    <TouchableOpacity
                      style={styles.detailLinkBtn}
                      onPress={() => v.setMedicaoSelecionada(ultima)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.detailLinkText}>Detalhes</Text>
                      <Ionicons name="chevron-forward" size={14} color={theme.colors.primary} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {v.carregandoHistorico ? (
                  <View style={{ paddingVertical: 20, alignItems: "center" }}>
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                  </View>
                ) : ultima ? (
                  <View style={styles.metricsRow}>
                    <View style={styles.metricTile}>
                      <Text style={styles.metricTileLbl} numberOfLines={1}>
                        PESO
                      </Text>
                      <Text style={styles.metricTileVal} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
                        {formatarValorBR(ultima.peso)} kg
                      </Text>
                    </View>
                    <View style={styles.metricTile}>
                      <Text style={styles.metricTileLbl} numberOfLines={1}>
                        GORDURA
                      </Text>
                      <Text
                        style={[styles.metricTileVal, { color: theme.colors.primary }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                      >
                        {formatarValorBR(ultima.percentual_gordura)}%
                      </Text>
                    </View>
                    <View style={styles.metricTile}>
                      <Text style={styles.metricTileLbl}>MME</Text>
                      <Text style={[styles.metricTileVal, { color: "#00E676" }]}>
                        {formatarValorBR(ultima.massa_muscular_esqueletica)} kg
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.emptySummaryText}>
                    Registre a primeira bioimpedância lendo o laudo com IA ou preenchendo os dados manualmente.
                  </Text>
                )}
              </View>

              <View style={styles.ctaWrap}>
                <Botao
                  title="Nova Bioimpedância"
                  variant="primary"
                  size="lg"
                  disabled={v.analisandoIA || v.loading}
                  onPress={() => v.setModalEscolhaVisivel(true)}
                  iconLeft={<Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />}
                />
              </View>

              <View style={styles.historyBlock}>
                <View style={styles.historyHeaderRow}>
                  <Text style={styles.historySectionTitle}>HISTÓRICO</Text>
                  <Text style={styles.historyCount}>{v.historicoBio.length} registros</Text>
                </View>

                {v.carregandoHistorico ? null : v.historicoBio.length === 0 ? (
                  <View style={styles.emptyHistoryBox}>
                    <Ionicons name="time-outline" size={24} color="#52525B" />
                    <Text style={styles.emptyHistoryText}>
                      As medições salvas aparecerão aqui em ordem cronológica.
                    </Text>
                  </View>
                ) : (
                  v.historicoBio.map((item) => {
                    const viaIA = String(item.origem_leitura || "").toLowerCase().startsWith("ia");
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.historyRow}
                        activeOpacity={0.8}
                        onPress={() => v.setMedicaoSelecionada(item)}
                      >
                        <View style={{ flex: 1 }}>
                          <View style={styles.historyRowTop}>
                            <Text style={styles.historyDate}>{isoParaBR(item.data_registro)}</Text>
                            <View style={[styles.originTag, viaIA && styles.originTagIA]}>
                              <Text style={[styles.originTagText, viaIA && { color: "#00E676" }]}>
                                {viaIA ? "IA" : "Manual"}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.historyMetricsLine}>
                            Peso {formatarValorBR(item.peso)} kg • Gordura {formatarValorBR(item.percentual_gordura)}%
                            {item.massa_muscular_esqueletica !== null && item.massa_muscular_esqueletica !== undefined
                              ? ` • MME ${formatarValorBR(item.massa_muscular_esqueletica)} kg`
                              : ""}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={17} color="#71717A" />
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {v.analisandoIA ? (
        <View style={styles.iaLoadingOverlay}>
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.iaLoadingCard}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.iaLoadingTitle}>Analisando Bioimpedância</Text>
            <Text style={styles.iaLoadingSub}>{v.etapaIATexto || "Interpretando indicadores com IA..."}</Text>
          </View>
        </View>
      ) : null}

      <BioDetalheModal
        item={v.medicaoSelecionada}
        onClose={() => v.setMedicaoSelecionada(null)}
        onAbrirLaudo={v.abrirLaudoPorPath}
      />

      <BioModals
        modalEscolhaVisivel={v.modalEscolhaVisivel}
        iaBloqueada={v.iaBloqueada}
        onFecharEscolha={() => v.setModalEscolhaVisivel(false)}
        onEscolherIA={v.iniciarFluxoIA}
        onEscolherManual={v.iniciarFluxoManual}
        modalOrigemVisivel={v.modalOrigemVisivel}
        onFecharOrigem={() => v.setModalOrigemVisivel(false)}
        onEscolherPdf={v.escolherPdf}
        onEscolherGaleria={v.escolherGaleria}
        onEscolherCamera={v.escolherCamera}
        previewImagemUri={v.previewImagemUri}
        onFecharPreviewImagem={() => v.setPreviewImagemUri(null)}
        feedback={v.feedback}
        onFecharFeedback={v.fecharFeedback}
        modalSucessoVisivel={v.modalSucessoVisivel}
        resumoSalvo={v.resumoSalvo}
        onConcluirSucesso={v.concluirESair}
      />

      <UpgradeModal
        visible={v.upgradeIAVisivel}
        tier="pro"
        audience={v.isAluno ? "aluno" : "personal"}
        title="Leitura de Bioimpedância com IA"
        description={
          v.isAluno
            ? "Envie o PDF ou foto do exame e deixe a IA extrair todos os indicadores automaticamente no plano Aluno Pro (R$ 14,90/mês)."
            : "Envie o PDF ou foto do exame e deixe a IA extrair todos os indicadores automaticamente no plano Personal Pro (R$ 39,90/mês)."
        }
        origin="bioimpedancia_ia"
        onClose={() => v.setUpgradeIAVisivel(false)}
      />
    </SafeAreaView>
  );
}
