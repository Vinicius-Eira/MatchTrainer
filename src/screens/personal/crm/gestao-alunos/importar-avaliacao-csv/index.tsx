import React from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "../../../../../components/ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { formatarNumeroBR } from "../../../../../domain/avaliacao-fisica/calculations";
import { theme } from "../../../../../theme/theme";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../../utils/responsive";
import { styles } from "./styles";
import { useImportarCsv } from "./use-importar-csv";

import { ModalScroll } from "../../../../../components/ui/modal-scroll";
export function ImportarAvaliacaoCsv({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const v = useImportarCsv(route, navigation);

  const corFeedback =
    v.feedback.tipo === "success" ? "#00E676" : v.feedback.tipo === "error" ? "#FF3B30" : "#FFD700";

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
        <TouchableOpacity style={styles.btnClose} onPress={v.cancelar} activeOpacity={0.75}>
          <Ionicons name="close" size={20} color="#FFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerKicker}>PLANILHA EXCEL / SHEETS</Text>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            Importar CSV
          </Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: getSafeBottomPadding(insets.bottom, 28) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Automatize suas planilhas</Text>
          <Text style={styles.heroDesc}>
            Selecione um arquivo .CSV com histórico de peso, bioimpedância, dobras cutâneas ou perimetria. O app valida
            cada linha e mostra uma prévia antes de gravar.
          </Text>

          <View style={styles.heroBtnsRow}>
            <TouchableOpacity
              style={styles.btnSecondary}
              onPress={v.baixarModeloCsv}
              disabled={v.baixandoModelo}
              activeOpacity={0.82}
            >
              {v.baixandoModelo ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Ionicons name="download-outline" size={16} color="#E4E4E7" />
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.btnSecondaryText}>Modelo CSV</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnPrimaryOutline}
              onPress={v.selecionarArquivoCsv}
              disabled={v.lendoArquivo || v.salvando}
              activeOpacity={0.82}
            >
              {v.lendoArquivo ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <>
                  <MaterialCommunityIcons name="file-delimited-outline" size={17} color={theme.colors.primary} />
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.btnPrimaryOutlineText}>
                    {v.resultado ? "Trocar CSV" : "Selecionar CSV"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {v.resultado ? (
          <>
            <View style={styles.summaryRow}>
              <View style={styles.summaryPill}>
                <Text style={[styles.summaryVal, { color: "#00E676" }]}>{v.resultado.totalValidas}</Text>
                <Text style={styles.summaryLbl}>VÁLIDAS</Text>
              </View>
              <View style={styles.summaryPill}>
                <Text style={[styles.summaryVal, { color: "#FF3B30" }]}>{v.resultado.totalComErro}</Text>
                <Text style={styles.summaryLbl}>COM ERRO</Text>
              </View>
              <View style={styles.summaryPill}>
                <Text style={[styles.summaryVal, { color: "#FFD700" }]}>{v.resultado.totalDuplicadas}</Text>
                <Text style={styles.summaryLbl}>DUPLICADAS</Text>
              </View>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>ARQUIVO & COLUNAS RECONHECIDAS</Text>
              <Text style={styles.infoText}>
                {v.nomeArquivo} (separador &ldquo;{v.resultado.separadorDetectado}&rdquo;)
              </Text>
              <Text style={[styles.infoText, { color: "#8E8E93", marginTop: 4 }]}>
                Campos mapeados: {v.resultado.colunasReconhecidas.join(", ")}
              </Text>
              {v.resultado.colunasIgnoradas.length > 0 ? (
                <Text style={[styles.infoText, { color: "#FFD700", marginTop: 4 }]}>
                  Ignoradas: {v.resultado.colunasIgnoradas.join(", ")}
                </Text>
              ) : null}
            </View>

            {v.resultado.totalDuplicadas > 0 ? (
              <View style={styles.dupToggleRow}>
                <TouchableOpacity
                  style={[styles.dupBtn, v.modoDuplicadas === "ignorar" && styles.dupBtnActive]}
                  onPress={() => v.setModoDuplicadas("ignorar")}
                >
                  <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.dupBtnText, v.modoDuplicadas === "ignorar" && styles.dupBtnTextActive]}>
                    Ignorar Duplicadas
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.dupBtn, v.modoDuplicadas === "atualizar" && styles.dupBtnActive]}
                  onPress={() => v.setModoDuplicadas("atualizar")}
                >
                  <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.dupBtnText, v.modoDuplicadas === "atualizar" && styles.dupBtnTextActive]}>
                    Atualizar Existentes
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Pré-visualização ({v.resultado.totalLinhas} linhas)</Text>

            {v.resultado.linhas.map((linha) => {
              const corBorda = !linha.valida
                ? "rgba(255, 59, 48, 0.48)"
                : linha.duplicadaNoBanco
                  ? "rgba(255, 215, 0, 0.45)"
                  : "rgba(0, 230, 118, 0.35)";
              const corBadge = !linha.valida ? "#FF3B30" : linha.duplicadaNoBanco ? "#FFD700" : "#00E676";
              const labelBadge = !linha.valida
                ? "Inválida"
                : linha.duplicadaNoBanco
                  ? v.modoDuplicadas === "atualizar"
                    ? "Atualizar"
                    : "Duplicada"
                  : "Pronta";

              return (
                <View key={linha.numeroLinha} style={[styles.rowCard, { borderColor: corBorda }]}>
                  <View style={styles.rowCardTop}>
                    <Text style={styles.rowLineNum}>
                      Linha {linha.numeroLinha} • {linha.dataExibicao}
                    </Text>
                    <View
                      style={[
                        styles.rowBadge,
                        { backgroundColor: `${corBadge}1A`, borderColor: `${corBadge}66` },
                      ]}
                    >
                      <Text style={[styles.rowBadgeText, { color: corBadge }]}>{labelBadge}</Text>
                    </View>
                  </View>

                  <Text style={styles.rowMetrics}>
                    {linha.tipoAvaliacao.toUpperCase()} • Peso: {formatarNumeroBR(linha.peso)} kg
                    {linha.percentualGordura !== null ? ` • Gordura: ${formatarNumeroBR(linha.percentualGordura)}%` : ""}
                    {linha.massaMagra !== null ? ` • M. Magra: ${formatarNumeroBR(linha.massaMagra)} kg` : ""}
                  </Text>

                  {linha.erros.map((erro, idx) => (
                    <Text key={idx} style={styles.rowErrorText}>
                      • {erro}
                    </Text>
                  ))}

                  {linha.avisos.map((aviso, idx) => (
                    <Text key={idx} style={styles.rowWarnText}>
                      • {aviso}
                    </Text>
                  ))}
                </View>
              );
            })}

            {v.resultado.totalValidas > 0 ? (
              <TouchableOpacity
                style={[styles.btnConfirmImport, v.salvando && { opacity: 0.7 }]}
                onPress={v.confirmarImportacao}
                disabled={v.salvando}
                activeOpacity={0.85}
              >
                {v.salvando ? (
                  <ActivityIndicator size="small" color="#00E676" />
                ) : (
                  <>
                    <Ionicons name="cloud-done-outline" size={20} color="#00E676" />
                    <Text style={styles.btnConfirmImportText}>
                      Importar {v.resultado.totalValidas} Avaliação(ões) Válida(s)
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <Modal visible={v.feedback.visivel} transparent animationType="fade" onRequestClose={v.fecharFeedback}>
        <View style={styles.modalOverlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[styles.modalCard, { borderColor: `${corFeedback}70` }]}>
            <ModalScroll centered>
              <View
                style={[
                  styles.modalIconRing,
                  { backgroundColor: `${corFeedback}1F`, borderColor: `${corFeedback}75` },
                ]}
              >
                <Ionicons
                  name={
                    v.feedback.tipo === "success"
                      ? "checkmark-done"
                      : v.feedback.tipo === "error"
                        ? "alert-circle-outline"
                        : "warning-outline"
                  }
                  size={32}
                  color={corFeedback}
                />
              </View>
              <Text style={[styles.modalKicker, { color: corFeedback }]}>
                {v.feedback.tipo === "success" ? "SUCESSO" : v.feedback.tipo === "error" ? "ERRO" : "ATENÇÃO"}
              </Text>
              <Text style={styles.modalTitle}>{v.feedback.titulo}</Text>
              <Text style={styles.modalSubtitle}>{v.feedback.mensagem}</Text>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: `${corFeedback}20`, borderColor: corFeedback }]}
                onPress={v.fecharFeedback}
                activeOpacity={0.85}
              >
                <Text style={[styles.modalBtnText, { color: corFeedback }]}>Entendi</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}