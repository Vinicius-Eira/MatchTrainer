import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BotaoVoltar } from "../../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { UpgradeModal } from "../../../../components/ui/upgrade-modal";
import { FLOATING_TAB_BAR_PADDING } from "../../../../components/ui/floating-tab-bar";
import { Text } from "../../../../components/ui/text";
import { EvolucaoCorporalChart } from "../../../../components/physical-assessment/body-progress-chart";
import { formatarNumeroBR, getAnaliseEsforcoRpe } from "../../../../domain/avaliacao-fisica/calculations";
import { BACK_BUTTON_SIZE, getSafeBottomPadding, getSafeTopPadding } from "../../../../utils/responsive";
import { MeuCorpoAluno } from "./body";
import { StrengthOverview } from "./strength-overview";
import { styles } from "./styles";
import { useProgress } from "./use-progress";

const BentoDesempenho = ({ valor, titulo, icone, descricao, corDestaque = "#FFF" }: any) => (
  <View style={styles.bentoDesempenhoCard}>
    <View style={styles.desempenhoHeaderRow}>
      <View style={styles.desempenhoIconWrap}>
        <Ionicons name={icone} size={14} color="#FF6B00" />
      </View>
      <Text style={styles.desempenhoTitle} numberOfLines={1} adjustsFontSizeToFit>
        {titulo}
      </Text>
    </View>
    <Text style={[styles.desempenhoValor, { color: corDestaque }]} numberOfLines={1} adjustsFontSizeToFit>
      {valor}
    </Text>
    <Text style={styles.desempenhoDesc} numberOfLines={1} adjustsFontSizeToFit>
      {descricao}
    </Text>
  </View>
);

export function Progress({ route, navigation }: any) {
  const { conexaoId, emAba } = route?.params || {};
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const v = useProgress(navigation, conexaoId);
  const larguraDescontoGrafico = Math.max(104, Math.min(116, Math.round(windowWidth * 0.29)));
  const scrollPaddingBottom = emAba
    ? Math.max(FLOATING_TAB_BAR_PADDING + insets.bottom, getSafeBottomPadding(insets.bottom, 28))
    : getSafeBottomPadding(insets.bottom, 28);

  const temHistorico = v.avaliacoes.length > 0;

  const progressoMeta = () => {
    if (!v.metaPesoResumo || !v.pesoInicialResumo) return 0;
    const range = Math.abs(v.pesoInicialResumo - v.metaPesoResumo);
    if (range === 0) return 100;
    const atual = Math.abs(v.pesoInicialResumo - v.pesoAtualResumo);
    return Math.min(Math.max((atual / range) * 100, 8), 100);
  };

  const calcularDistanciaMeta = () => {
    if (!v.metaPesoResumo || !v.pesoAtualResumo) return "Defina sua meta";
    const diff = Number((v.pesoAtualResumo - v.metaPesoResumo).toFixed(1));
    if (Math.abs(diff) <= 0.3) return "Meta Atingida!";
    return diff > 0
      ? `Faltam -${formatarNumeroBR(diff)} kg`
      : `Faltam +${formatarNumeroBR(Math.abs(diff))} kg`;
  };

  const isAbaixo = v.imcResumo.classificacao === "Abaixo";
  const isNormal = v.imcResumo.classificacao === "Normal";
  const isSobrepeso = v.imcResumo.classificacao === "Sobrepeso";
  const isObeso = v.imcResumo.classificacao === "Obeso";

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
        {emAba ? (
          <View style={{ width: BACK_BUTTON_SIZE }} />
        ) : (
          <BotaoVoltar onPress={v.voltar} />
        )}
        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
          SUA EVOLUÇÃO
        </Text>
        <View style={{ width: BACK_BUTTON_SIZE }} />
      </View>

      <View style={styles.tabSwitchContainer}>
        <TouchableOpacity
          style={[styles.tabSwitchBtn, v.abaAtiva === "evolucao" && styles.tabSwitchBtnActive]}
          onPress={() => v.setAbaAtiva("evolucao")}
        >
          <Text
            style={[styles.tabSwitchText, v.abaAtiva === "evolucao" && styles.tabSwitchTextActive]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            DESEMPENHO
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabSwitchBtn, v.abaAtiva === "corpo" && styles.tabSwitchBtnActive]}
          onPress={() => v.setAbaAtiva("corpo")}
        >
          <Text
            style={[styles.tabSwitchText, v.abaAtiva === "corpo" && styles.tabSwitchTextActive]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            MEU CORPO
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabSwitchBtn, v.abaAtiva === "cargas" && styles.tabSwitchBtnActive]}
          onPress={() => v.setAbaAtiva("cargas")}
        >
          <Text
            style={[styles.tabSwitchText, v.abaAtiva === "cargas" && styles.tabSwitchTextActive]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            CARGAS
          </Text>
        </TouchableOpacity>
      </View>

      {v.loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF6B00" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: 6, paddingBottom: scrollPaddingBottom },
          ]}
        >
          {v.conexaoIdReal ? (
            <View style={styles.coachCardWrapper}>
              <LinearGradient colors={["rgba(255, 107, 0, 0.14)", "transparent"]} style={styles.absoluteFill} />
              <View style={styles.coachHeader}>
                <View style={styles.coachTitleRow}>
                  <View style={styles.coachIconBadge}>
                    <Ionicons name="chatbubble-ellipses" size={15} color="#FF6B00" />
                  </View>
                  <View style={styles.coachTextWrap}>
                    <Text style={styles.coachTitle} numberOfLines={1} adjustsFontSizeToFit>
                      Feedback do Treinador
                    </Text>
                    <Text style={styles.coachSubTitle} numberOfLines={2}>
                      Orientação sobre o seu acompanhamento
                    </Text>
                  </View>
                </View>
                <View style={styles.coachDateBadge}>
                  <Text style={styles.coachDate}>{v.mensagemPersonal.data}</Text>
                </View>
              </View>
              <View style={styles.coachQuoteBox}>
                <Text style={[styles.coachMessage, !v.mensagemPersonal.temRecado && { color: "#71717A", fontStyle: "italic" }]}>
                  {v.mensagemPersonal.texto}
                </Text>
              </View>
            </View>
          ) : null}

          {v.abaAtiva === "evolucao" && (
            <>
              <View style={styles.section}>
                <View style={styles.sectionHeaderWithBadge}>
                  <View style={styles.sectionHeaderTitleWrap}>
                    <Text style={styles.mainSectionTitle} numberOfLines={1} adjustsFontSizeToFit>
                      Seu Progresso
                    </Text>
                    <Text style={styles.mainSectionSub} numberOfLines={2}>
                      {temHistorico ? `Última avaliação: ${v.dataUltimaAvaliacao}` : "Acompanhamento de Peso e Metas"}
                    </Text>
                  </View>
                  <View style={[styles.estadoBadge, temHistorico && styles.estadoBadgeAtivo]}>
                    <Ionicons
                      name={temHistorico ? "checkmark-circle" : "flag-outline"}
                      size={12}
                      color={temHistorico ? "#00E676" : "#FF6B00"}
                    />
                    <Text style={[styles.estadoBadgeText, temHistorico && { color: "#00E676" }]} numberOfLines={1}>
                      {temHistorico ? "Avaliação Ativa" : "Ponto de Partida"}
                    </Text>
                  </View>
                </View>

                <View style={styles.resumoAtualCard}>
                  <View style={styles.resumoValoresRow}>
                    <View style={styles.resumoColLeft}>
                      <Text style={styles.resumoLabel} numberOfLines={1}>
                        PESO ATUAL
                      </Text>
                      <View style={styles.resumoBigValueRow}>
                        <Text style={styles.resumoBigValue} numberOfLines={1} adjustsFontSizeToFit>
                          {v.pesoAtualFormatado}
                        </Text>
                        <Text style={styles.resumoBigUnit}>kg</Text>
                      </View>
                      {v.comparacaoResumo.peso.disponivel && v.comparacaoResumo.peso.texto ? (
                        <View
                          style={[
                            styles.diffPill,
                            { backgroundColor: `${v.comparacaoResumo.peso.cor}22` },
                          ]}
                        >
                          <Text
                            style={{ color: v.comparacaoResumo.peso.cor, fontSize: 10, fontWeight: "900" }}
                            numberOfLines={1}
                          >
                            {v.comparacaoResumo.peso.texto}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.resumoVerticalDivider} />

                    <View style={styles.resumoColRight}>
                      <Text style={styles.resumoLabel} numberOfLines={1}>
                        SUA META
                      </Text>
                      <View style={styles.resumoBigValueRowRight}>
                        <Text style={styles.resumoMetaValue} numberOfLines={1} adjustsFontSizeToFit>
                          {v.metaPesoFormatada}
                        </Text>
                        <Text style={styles.resumoBigUnit}>kg</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.metaStatusRow}>
                    <View style={styles.metaStatusItem}>
                      <Ionicons name="analytics-outline" size={14} color="#FF6B00" style={{ marginRight: 5 }} />
                      <Text style={styles.metaStatusLabel}>Meta: </Text>
                      <Text style={styles.metaStatusHighlight} numberOfLines={1} adjustsFontSizeToFit>
                        {calcularDistanciaMeta()}
                      </Text>
                    </View>
                    <View style={styles.metaStatusItem}>
                      <Text style={styles.metaStatusLabel}>
                        IMC {v.imcResumo.valor ? formatarNumeroBR(v.imcResumo.valor) : "--"} •{" "}
                      </Text>
                      <Text style={[styles.metaStatusHighlight, { color: v.imcResumo.cor }]} numberOfLines={1}>
                        {v.imcResumo.classificacao}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.imcBarContainer}>
                    <View style={[styles.imcBarSegment, { flex: 1.2, backgroundColor: isAbaixo ? "#FF6B00" : "#16161A" }]}>
                      <Text
                        style={[styles.imcBarText, { color: isAbaixo ? "#000" : "#666" }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        ABAIXO
                      </Text>
                    </View>
                    <View style={[styles.imcBarSegment, { flex: 2, backgroundColor: isNormal ? "#00E676" : "#16161A" }]}>
                      <Text
                        style={[styles.imcBarText, { color: isNormal ? "#000" : "#666" }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        NORMAL
                      </Text>
                    </View>
                    <View style={[styles.imcBarSegment, { flex: 1.5, backgroundColor: isSobrepeso ? "#FF6B00" : "#16161A" }]}>
                      <Text
                        style={[styles.imcBarText, { color: isSobrepeso ? "#000" : "#666" }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        ACIMA
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.imcBarSegment,
                        { flex: 1, borderRightWidth: 0, backgroundColor: isObeso ? "#EF4444" : "#16161A" },
                      ]}
                    >
                      <Text
                        style={[styles.imcBarText, { color: isObeso ? "#FFF" : "#666" }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        OBESO
                      </Text>
                    </View>
                  </View>

                  {!temHistorico ? (
                    <View style={styles.metaProgressBox}>
                      <View style={styles.metaProgressHeaderRow}>
                        <Text style={styles.metaProgressTitle} numberOfLines={1}>
                          PROGRESSO ATÉ A META
                        </Text>
                        <Text style={styles.metaProgressPercent} numberOfLines={1}>
                          {v.metaPesoResumo > 0 ? `${Math.round(progressoMeta())}%` : "Meta pendente"}
                        </Text>
                      </View>
                      <View style={styles.metaProgressBarBg}>
                        <View style={[styles.metaProgressBarFill, { width: `${progressoMeta()}%` }]} />
                      </View>
                      <View style={styles.metaProgressFooterRow}>
                        <Text style={styles.metaSubLabel} numberOfLines={1}>
                          Início: {v.pesoInicialFormatado} kg
                        </Text>
                        <Text style={styles.metaSubLabel} numberOfLines={1}>
                          Alvo: {v.metaPesoFormatada} kg
                        </Text>
                      </View>
                      <View style={styles.smartNutriHintBox}>
                        <Ionicons name="trending-up" size={18} color="#FF6B00" />
                        <Text style={styles.smartNutriHintText}>
                          Sua curva de evolução aparecerá aqui assim que sua primeira avaliação física for registrada.
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>

                {temHistorico ? (
                  <View style={{ marginTop: 14 }}>
                    <EvolucaoCorporalChart
                      avaliacoes={v.avaliacoes}
                      metaPeso={v.metaPesoNum}
                      larguraDesconto={larguraDescontoGrafico}
                    />
                  </View>
                ) : null}
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Desempenho Acumulado</Text>

                <View style={styles.bentoDesempenhoRow}>
                  <BentoDesempenho
                    titulo="SEQUÊNCIA"
                    valor={v.resumoTreinos.streak}
                    icone="flame"
                    descricao="Dias seguidos"
                    corDestaque="#FF6B00"
                  />
                  <BentoDesempenho
                    titulo="CONCLUÍDOS"
                    valor={v.resumoTreinos.concluidos}
                    icone="checkmark-circle"
                    descricao="Total geral"
                    corDestaque="#FFFFFF"
                  />
                  <BentoDesempenho
                    titulo="NO MÊS"
                    valor={v.resumoTreinos.ultimos30Dias}
                    icone="calendar"
                    descricao="Últimos 30 dias"
                    corDestaque="#00E676"
                  />
                </View>
              </View>

              <View style={[styles.section, { marginBottom: 40 }]}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Últimos Treinos Salvos</Text>
                  <Text style={styles.sectionCountText}>{v.historico.length} sessões</Text>
                </View>

                <View style={styles.listContainer}>
                  {v.historico.length > 0 ? (
                    v.historico.map((hist: any) => {
                      const analise = getAnaliseEsforcoRpe(hist.rpe);

                      return (
                        <View key={hist.id} style={styles.treinoLogCard}>
                          <View style={styles.treinoLogTopRow}>
                            <View style={styles.treinoLogLeftRow}>
                              <View style={styles.treinoLogIconBox}>
                                <Ionicons name="barbell" size={18} color="#FF6B00" />
                              </View>
                              <View style={styles.treinoLogTitleWrap}>
                                <Text style={styles.treinoLogTitle} numberOfLines={1}>
                                  {hist.treino}
                                </Text>
                                <View style={styles.treinoLogDateRow}>
                                  <Ionicons name="calendar-outline" size={11} color="#888" style={{ marginRight: 4 }} />
                                  <Text style={styles.treinoLogDateText} numberOfLines={1}>
                                    Realizado em {hist.data}
                                  </Text>
                                </View>
                              </View>
                            </View>

                            <View
                              style={[
                                styles.rpeBadge,
                                { backgroundColor: `${analise.cor}18`, borderColor: `${analise.cor}45` },
                              ]}
                            >
                              <Ionicons name="flame" size={13} color={analise.cor} />
                              <Text style={[styles.rpeBadgeText, { color: analise.cor }]}>{analise.label}</Text>
                            </View>
                          </View>

                          <View style={styles.treinoLogBottomPanel}>
                            <View style={styles.treinoLogAnalysisHeader}>
                              <View style={styles.treinoLogAnalysisLeft}>
                                <Ionicons name="pulse" size={14} color={analise.cor} style={{ marginRight: 6 }} />
                                <Text style={styles.treinoLogAnalysisTitle} numberOfLines={1}>
                                  {analise.texto}
                                </Text>
                              </View>
                              <Text style={[styles.treinoLogIntensityPct, { color: analise.cor }]} numberOfLines={1}>
                                {analise.percentual}% INTENSIDADE
                              </Text>
                            </View>

                            <View style={styles.treinoLogBarBg}>
                              <View
                                style={[
                                  styles.treinoLogBarFill,
                                  { width: `${analise.percentual}%`, backgroundColor: analise.cor },
                                ]}
                              />
                            </View>

                            <Text style={styles.treinoLogAnalysisSub}>{analise.sub}</Text>

                            <View style={styles.sessionPillsRow}>
                              <View style={styles.sessionPillItem}>
                                <Ionicons name="time-outline" size={13} color="#FF6B00" style={{ marginRight: 5 }} />
                                <Text style={styles.sessionPillText}>
                                  {hist.duracaoReal ? `Duração: ${hist.duracaoReal}` : "Sessão Registrada"}
                                </Text>
                              </View>
                              {hist.volumeReal ? (
                                <View style={styles.sessionPillItem}>
                                  <MaterialCommunityIcons
                                    name="weight-kilogram"
                                    size={14}
                                    color="#FF6B00"
                                    style={{ marginRight: 5 }}
                                  />
                                  <Text style={styles.sessionPillText}>Volume: {hist.volumeReal}</Text>
                                </View>
                              ) : null}
                            </View>

                            {hist.comentarioAluno ? (
                              <View style={styles.comentarioAlunoBox}>
                                <Ionicons
                                  name="chatbox-ellipses-outline"
                                  size={13}
                                  color="#FF6B00"
                                  style={{ marginRight: 6, marginTop: 1 }}
                                />
                                <Text style={styles.comentarioAlunoText}>{hist.comentarioAluno}</Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <View style={styles.emptyHistoryCard}>
                      <MaterialCommunityIcons
                        name="chart-bell-curve-cumulative"
                        size={36}
                        color="#333"
                        style={{ marginBottom: 10 }}
                      />
                      <Text style={styles.emptyHistoryText}>
                        Nenhum treino concluído ainda.{"\n"}Finalize sua próxima sessão para gerar seu histórico.
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </>
          )}

          {v.abaAtiva === "corpo" && (
            <MeuCorpoAluno
              avaliacoes={v.avaliacoes}
              indiceSelecionado={v.indiceSelecionado}
              setIndiceSelecionado={v.setIndiceSelecionado}
              bioAtual={v.bioAtual}
              bioAnterior={v.bioAnterior}
              comparacaoAtual={v.comparacaoAtual}
              metadataAtual={v.metadataAtual}
              segmentarAtual={v.segmentarAtual}
              segmentarAnterior={v.segmentarAnterior}
              perimetriaAtual={v.perimetriaAtual}
              mmeAtual={v.mmeAtual}
              massaMagraAtual={v.massaMagraAtual}
              massaGordaAtual={v.massaGordaAtual}
              imcAtual={v.imcAtual}
              rcqAtual={v.rcqAtual}
              tipoSegmentar={v.tipoSegmentar}
              setTipoSegmentar={v.setTipoSegmentar}
              onImportarBio={v.abrirImportarBio}
              onAbrirLaudoOriginal={v.abrirLaudoOriginal}
              isAutonomo={!v.conexaoIdReal}
            />
          )}

          {v.abaAtiva === "cargas" && (
            <StrengthOverview
              sessions={v.analiseCargas.sessoes}
              muscleGroups={v.analiseCargas.evolucaoGrupos}
              exercises={v.analiseCargas.exercicios}
            />
          )}
        </ScrollView>
      )}

      <UpgradeModal
        visible={v.upgradeBioVisivel}
        tier="pro"
        audience="aluno"
        title="Bioimpedância com IA"
        description="Envie o PDF ou foto do exame e acompanhe toda a sua evolução corporal automaticamente no plano Aluno Pro (R$ 14,90/mês)."
        origin="progress_bioimpedancia"
        onClose={() => v.setUpgradeBioVisivel(false)}
      />

      <FeedbackModal
        visible={v.feedbackModal.visible}
        variant={v.feedbackModal.variant}
        title={v.feedbackModal.title}
        message={v.feedbackModal.message}
        onConfirm={v.fecharFeedback}
      />
    </SafeAreaView>
  );
}