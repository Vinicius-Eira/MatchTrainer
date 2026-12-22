import React from "react";
import { StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Text } from "../../../../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BarChart } from "react-native-gifted-charts";
import { ProBadge } from "../../../../../../components/ui/pro-badge";
import { AlunoRiscoItem, BusinessKPIs, formatarMoeda, InsightBusiness } from "../use-painel-crescimento";
import { styles } from "./styles";

const MESES_NOME_CURTO = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

interface AbaNegocioCaixaProps {
  kpis: BusinessKPIs | null;
  metricas: {
    mrrAtual: number;
    mrrAnterior: number;
    ticketMedio: number;
    ticketReferencia: number;
    crescimentoPct: number | null;
    valorMeta: number | null;
    faltamReais: number;
    alunosParaMeta: number;
    diasParaMeta: number | null;
  };
  insightAtual: InsightBusiness | null;
  alunosRisco: AlunoRiscoItem[];
  limiteAlunosAtingido?: boolean;
  onExecutarInsight: (rota?: string) => void;
  onAbrirModalMeta: () => void;
  onAbrirInfo: (titulo: string, texto: string, dica: string) => void;
  onAbrirAbaMarca: () => void;
  onNovoConvite?: () => void;
  navigation: any;
}

export function NegocioCaixa({
  kpis,
  metricas,
  insightAtual,
  alunosRisco,
  limiteAlunosAtingido = false,
  onExecutarInsight,
  onAbrirModalMeta,
  onAbrirInfo,
  onAbrirAbaMarca,
  onNovoConvite,
  navigation,
}: AbaNegocioCaixaProps) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(200, width - 92);
  const {
    mrrAtual,
    mrrAnterior,
    ticketMedio,
    ticketReferencia,
    crescimentoPct,
    valorMeta,
    faltamReais,
    alunosParaMeta,
    diasParaMeta,
  } = metricas;

  const progressoPct = valorMeta && valorMeta > 0 ? Math.min((mrrAtual / valorMeta) * 100, 100) : 0;
  const isPositivo = (crescimentoPct ?? 0) >= 0;
  const growthColor = isPositivo ? "#00E676" : "#FF3B30";
  const growthBg = isPositivo ? "rgba(0, 230, 118, 0.14)" : "rgba(255, 59, 48, 0.14)";
  const growthIcon = isPositivo ? "trending-up" : "trending-down";

  const score = kpis?.score || 0;
  let scoreColor = "#FF3B30";
  let scoreText = "Atenção Urgente";
  const motivosNegativos = (kpis?.score_motivos || []).filter((motivo) => motivo.tipo === "negativo");
  const scoreDesc =
    motivosNegativos.length > 0
      ? `${motivosNegativos.length} ${motivosNegativos.length === 1 ? "ponto pede" : "pontos pedem"} sua atenção na lista abaixo.`
      : "Nenhum ponto negativo nos seus dados de hoje.";
  if (score >= 80) {
    scoreColor = "#00E676";
    scoreText = "Operação Elite";
  } else if (score >= 55) {
    scoreColor = "#FF6B00";
    scoreText = "Em Evolução";
  }

  const qtdConsultoria = kpis?.distribuicao?.consultoria || 0;
  const qtdPresencial = kpis?.distribuicao?.presencial || 0;
  const receitaConsultoria = Number(kpis?.distribuicao?.receita_consultoria || 0);
  const receitaPresencial = Number(kpis?.distribuicao?.receita_presencial || 0);
  const totalDist = qtdConsultoria + qtdPresencial;
  const pctConsultoria = totalDist > 0 ? (qtdConsultoria / totalDist) * 100 : 0;
  const pctPresencial = totalDist > 0 ? (qtdPresencial / totalDist) * 100 : 0;

  const historico = kpis?.historico || [];
  const faturamentoMaximo = historico.length > 0 ? Math.max(...historico.map((d) => Number(d.faturamento || 0))) : 0;
  const valorLinhaReferencia = valorMeta || faturamentoMaximo;

  const chartData = historico.map((item) => {
    const mesIndex =
      typeof item.mes_num === "number"
        ? item.mes_num - 1
        : Math.max(0, Math.min(11, parseInt(String(item.mes_ref || "2026-01").split("-")[1] || "1", 10) - 1));
    const val = Number(item.faturamento || 0);
    const isRecord = val === faturamentoMaximo && val > 0;

    return {
      value: val,
      label: MESES_NOME_CURTO[mesIndex] || "",
      frontColor: isRecord ? "#00E676" : "#FF6B00",
      gradientColor: isRecord ? "#00B248" : "#B84700",
      topLabelComponent: isRecord
        ? () => <Ionicons name="trophy" size={14} color="#00E676" style={{ marginBottom: 4 }} />
        : undefined,
      labelTextStyle: {
        color: isRecord ? "#FFF" : "#888",
        fontSize: 11,
        fontWeight: (isRecord ? "bold" : "normal") as "bold" | "normal",
      },
    };
  });

  const maxValueY = Math.max(faturamentoMaximo, valorLinhaReferencia, 100) * 1.2;

  const checklistMarca = Array.isArray(kpis?.marca?.checklist) ? kpis.marca.checklist : [];
  const scoreMarca = Number(kpis?.marca?.score_marca || 0);
  const metaDefinida = Boolean(valorMeta && valorMeta > 0);
  const temAlunoAtivo = Number(kpis?.alunos_ativos || 0) >= 1;
  const vitrineCompleta =
    scoreMarca >= 80 || (checklistMarca.length > 0 && checklistMarca.every((item) => item.concluido));

  const primeirosPassos = [
    {
      id: "meta",
      label: "Definir sua meta mensal de faturamento",
      concluido: metaDefinida,
      onPress: onAbrirModalMeta,
    },
    {
      id: "aluno",
      label: "Ter pelo menos 1 aluno ativo",
      concluido: temAlunoAtivo,
      onPress: () => (onNovoConvite ? onNovoConvite() : navigation.navigate("AdicionarAluno")),
    },
    {
      id: "vitrine",
      label: "Completar sua vitrine de autoridade",
      concluido: vitrineCompleta,
      onPress: onAbrirAbaMarca,
    },
  ];
  const passosConcluidos = primeirosPassos.filter((item) => item.concluido).length;
  const mostrarPrimeirosPassos = Boolean(kpis) && passosConcluidos < primeirosPassos.length;

  const abrirInfoMRR = () =>
    onAbrirInfo(
      "Receita Fixa Mensal (MRR)",
      "É a soma das mensalidades recorrentes dos seus alunos ativos neste mês. Exemplo: 10 alunos pagando R$ 250,00/mês geram um MRR de R$ 2.500,00.",
      "Reter 2 alunos de R$ 250,00/mês garante R$ 6.000,00 no seu ano. Constância mensal vale mais do que vendas avulsas isoladas."
    );

  const abrirInfoTicketMedio = () =>
    onAbrirInfo(
      "Ticket Médio",
      "É o valor médio mensal pago por cada aluno ativo (MRR dividido pela quantidade de contratos ativos). Exemplo: R$ 3.000,00 com 10 alunos dá ticket médio de R$ 300,00.",
      "Subir o ticket médio de R$ 250,00 para R$ 300,00 em 12 alunos gera R$ 600,00 extras por mês sem precisar captar nenhum aluno novo."
    );

  const abrirInfoMetaMensal = () =>
    onAbrirInfo(
      "Meta Mensal",
      "É o faturamento fixo que você quer atingir no mês. Exemplo: se seu MRR atual é R$ 2.000,00, sua meta é R$ 3.500,00 e seu ticket é R$ 250,00, faltam 6 alunos novos.",
      "Defina um alvo realista para os próximos 30 dias. O MatchBusiness calcula automaticamente quantos alunos faltam para você bater a meta."
    );

  const abrirInfoScore = () =>
    onAbrirInfo(
      "Score Operacional",
      "Nota de 0 a 100 calculada automaticamente a partir da conversão de Matches, faturas em atraso, cancelamentos dos últimos 30 dias e variação da sua receita fixa.",
      Number(kpis?.receita_atraso || 0) > 0
        ? `Você tem ${formatarMoeda(kpis?.receita_atraso)} em atraso neste mês. Receber esse valor é o caminho mais rápido para subir seu score.`
        : "Suas faturas do mês não têm atraso. Para manter o score alto, evite cancelamentos e responda rápido aos novos Matches."
    );

  const getCorPrioridade = (prioridade: AlunoRiscoItem["prioridade"]) => {
    if (prioridade === "alta") return "#FF3B30";
    if (prioridade === "media") return "#FF6B00";
    return "#A1A1AA";
  };

  const abrirFichaAluno = (item: AlunoRiscoItem) => {
    const params = {
      aluno: {
        id: item.aluno_id,
        nome: item.nome,
        email: item.email || "",
      },
      alunoId: item.aluno_id,
      conexaoId: item.conexao_id,
      nomeAluno: item.nome,
    };

    try {
      let nav = navigation;
      while (nav) {
        const state = nav.getState?.();
        if (state?.routeNames?.includes("VisaoAluno")) {
          nav.navigate("VisaoAluno", params);
          return;
        }
        nav = nav.getParent?.();
      }
      navigation.navigate("VisaoAluno", params);
    } catch (err) {
      console.log("Erro ao navegar para VisaoAluno:", err);
    }
  };

  return (
    <View>
      {mostrarPrimeirosPassos ? (
        <View style={styles.firstStepsCard}>
          <View style={styles.firstStepsHeader}>
            <View style={styles.firstStepsTitleGroup}>
              <Ionicons name="checkmark-done-circle-outline" size={16} color="#FF6B00" />
              <Text style={styles.firstStepsTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                Primeiros passos no MatchBusiness
              </Text>
            </View>
            <View style={styles.firstStepsCountPill}>
              <Text style={styles.firstStepsCountText}>
                {passosConcluidos}/{primeirosPassos.length}
              </Text>
            </View>
          </View>

          <View style={styles.firstStepsTrack}>
            <View
              style={[
                styles.firstStepsFill,
                { width: `${Math.round((passosConcluidos / primeirosPassos.length) * 100)}%` },
              ]}
            />
          </View>

          <View style={styles.firstStepsList}>
            {primeirosPassos.map((item, idx) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.firstStepsRow,
                  idx === primeirosPassos.length - 1 && styles.firstStepsRowLast,
                ]}
                onPress={item.onPress}
                disabled={item.concluido}
                activeOpacity={0.78}
              >
                <Ionicons
                  name={item.concluido ? "checkmark-circle" : "ellipse-outline"}
                  size={18}
                  color={item.concluido ? "#00E676" : "#FF6B00"}
                />
                <Text
                  style={[styles.firstStepsRowText, item.concluido && styles.firstStepsRowTextDone]}
                  numberOfLines={2}
                >
                  {item.label}
                </Text>
                {item.concluido ? (
                  <Text style={styles.firstStepsDoneTag}>OK</Text>
                ) : (
                  <Ionicons name="chevron-forward" size={15} color="#71717A" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      {insightAtual && (
        <View style={styles.aiCardContainer}>
          <View style={styles.aiHeaderRow}>
            <Ionicons name="flag-outline" size={15} color="#FF6B00" />
            <Text style={styles.aiTitle}>PRIORIDADE DO DIA</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <View style={styles.aiIconBox}>
              <Ionicons name={insightAtual.icone} size={22} color="#FF6B00" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.aiHeadline}>{insightAtual.titulo}</Text>
              <Text style={styles.aiText}>{insightAtual.texto}</Text>
            </View>
          </View>
          {insightAtual.ctaLabel && (
            <TouchableOpacity
              style={styles.aiActionBtn}
              onPress={() => onExecutarInsight(insightAtual.ctaRota)}
              activeOpacity={0.8}
            >
              {insightAtual.ctaRota === "AdicionarAluno" && limiteAlunosAtingido ? (
                <Ionicons name="lock-closed" size={13} color="#FF6B00" />
              ) : null}
              <Text
                style={[styles.aiActionBtnText, { flexShrink: 1 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {insightAtual.ctaLabel}
              </Text>
              {insightAtual.ctaRota === "AdicionarAluno" && limiteAlunosAtingido ? (
                <ProBadge tier="pro" />
              ) : (
                <Ionicons name="arrow-forward" size={14} color="#FF6B00" />
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={styles.mrrCard}>
        <LinearGradient colors={["rgba(255, 107, 0, 0.12)", "transparent"]} style={StyleSheet.absoluteFill} />
        <View style={styles.mrrHeader}>
          <View style={styles.mrrLabelRow}>
            <Text style={styles.mrrLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              Receita Fixa Mensal (MRR)
            </Text>
            <TouchableOpacity style={styles.btnInfo} onPress={abrirInfoMRR} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="information-circle-outline" size={16} color="#888" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.btnEditarMetaPill} onPress={onAbrirModalMeta} activeOpacity={0.75}>
            <Ionicons name="pencil" size={13} color="#FF6B00" />
            <Text style={styles.btnEditarMetaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {valorMeta ? "Editar Meta" : "Definir Meta"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mrrValueRow}>
          <Text
            style={[styles.mrrValue, { flexShrink: 1 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {formatarMoeda(mrrAtual)}
          </Text>
          <View style={[styles.badgeGrowth, { backgroundColor: growthBg, borderColor: `${growthColor}40` }]}>
            <Ionicons name={growthIcon} size={13} color={growthColor} style={{ marginRight: 4 }} />
            <Text style={[styles.badgeGrowthText, { color: growthColor }]}>
              {crescimentoPct === null
                ? "Sem mês anterior"
                : `${isPositivo ? "+" : ""}${crescimentoPct.toFixed(1)}%`}
            </Text>
          </View>
        </View>

        <View style={styles.mrrHistoryRow}>
          <View style={[styles.mrrHistoryItem, { flex: 1, minWidth: 0 }]}>
            <Text style={styles.mrrHistoryLabel} numberOfLines={1}>
              Mês Anterior
            </Text>
            <Text style={styles.mrrHistoryValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {formatarMoeda(mrrAnterior)}
            </Text>
          </View>
          <View style={[styles.mrrHistoryItem, { flex: 1, minWidth: 0, alignItems: "flex-end" }]}>
            <View style={styles.inlineInfoRow}>
              <Text style={styles.mrrHistoryLabel} numberOfLines={1}>
                Ticket Médio
              </Text>
              <TouchableOpacity
                style={styles.btnInfoCompact}
                onPress={abrirInfoTicketMedio}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="information-circle-outline" size={14} color="#888" />
              </TouchableOpacity>
            </View>
            <Text
              style={[styles.mrrHistoryValue, { color: "#FF6B00" }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {formatarMoeda(ticketMedio)}
            </Text>
          </View>
        </View>

        {valorMeta ? (
          <View style={styles.metaProgressoContainer}>
            <View style={styles.metaProgressoHeader}>
              <View style={styles.inlineInfoRow}>
                <Text style={styles.metaProgressoLabel}>Meta Mensal</Text>
                <TouchableOpacity
                  style={styles.btnInfoCompact}
                  onPress={abrirInfoMetaMensal}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="information-circle-outline" size={14} color="#888" />
                </TouchableOpacity>
              </View>
              <Text style={styles.metaProgressoValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                {progressoPct.toFixed(0)}% ({formatarMoeda(valorMeta)})
              </Text>
            </View>
            <View style={styles.metaBarBg}>
              <View
                style={[
                  styles.metaBarFill,
                  { width: `${progressoPct}%`, backgroundColor: progressoPct >= 100 ? "#00E676" : "#FF6B00" },
                ]}
              />
            </View>

            {faltamReais > 0 ? (
              <View style={styles.insightPredicaoBox}>
                <Ionicons name="calculator-outline" size={18} color="#FF6B00" />
                <Text style={styles.insightPredicaoText}>
                  Faltam <Text style={{ color: "#FFF" }}>{formatarMoeda(faltamReais)}</Text>
                  {alunosParaMeta > 0 ? (
                    <>
                      , ou cerca de{" "}
                      <Text style={{ color: "#FFF" }}>
                        {alunosParaMeta} {alunosParaMeta === 1 ? "novo aluno" : "novos alunos"}
                      </Text>{" "}
                      a {formatarMoeda(ticketReferencia)}
                    </>
                  ) : null}
                  {diasParaMeta !== null ? ` (~${diasParaMeta} dias no ritmo atual).` : "."}
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.insightPredicaoBox,
                  { backgroundColor: "rgba(0, 230, 118, 0.12)", borderColor: "rgba(0, 230, 118, 0.35)" },
                ]}
              >
                <Ionicons name="trophy" size={18} color="#00E676" />
                <Text style={[styles.insightPredicaoText, { color: "#00E676" }]}>
                  Meta mensal batida! Eleve o alvo para continuar acelerando seu faturamento.
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.metaVaziaWrapper}>
            <TouchableOpacity onPress={onAbrirModalMeta} style={styles.btnMetaVazia} activeOpacity={0.75}>
              <Ionicons name="flag-outline" size={16} color="#FF6B00" style={{ marginRight: 6 }} />
              <Text
                style={styles.btnMetaVaziaText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                Definir Meta de Faturamento Mensal
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnMetaVaziaInfo}
              onPress={abrirInfoMetaMensal}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="information-circle-outline" size={18} color="#888" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.scoreCard}>
        <View style={styles.scoreMainRow}>
          <View
            style={[
              styles.scoreCircle,
              {
                borderColor: scoreColor,
                shadowColor: scoreColor,
                backgroundColor: `${scoreColor}14`,
              },
            ]}
          >
            <Text style={styles.scoreNumber}>{score}</Text>
            <Text style={styles.scoreMax}>/100</Text>
          </View>
          <View style={styles.scoreTextContainer}>
            <View style={styles.scoreLabelRow}>
              <Text style={styles.scoreLabel}>Score Operacional</Text>
              <TouchableOpacity
                style={styles.btnInfo}
                onPress={abrirInfoScore}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="information-circle-outline" size={14} color="#9A9AA6" />
              </TouchableOpacity>
            </View>
            <View style={[styles.scoreStatusPill, { backgroundColor: `${scoreColor}1A`, borderColor: `${scoreColor}55` }]}>
              <View style={[styles.scoreStatusDot, { backgroundColor: scoreColor }]} />
              <Text style={[styles.scoreStatusTitle, { color: scoreColor }]} numberOfLines={1}>
                {scoreText}
              </Text>
            </View>
            <Text style={styles.scoreDesc}>{scoreDesc}</Text>
          </View>
        </View>

        {kpis?.score_motivos && kpis.score_motivos.length > 0 && (
          <View style={styles.scoreRaioXContainer}>
            <Text style={styles.scoreRaioXTitle}>ORIENTAÇÕES PRÁTICAS</Text>
            {kpis.score_motivos.map((motivo, index) => {
              const positivo = motivo.tipo === "positivo";
              return (
                <View
                  key={index}
                  style={[
                    styles.scoreRaioXItem,
                    positivo ? styles.scoreRaioXItemPos : styles.scoreRaioXItemNeg,
                    index === kpis.score_motivos.length - 1 && { marginBottom: 0 },
                  ]}
                >
                  <Ionicons
                    name={positivo ? "checkmark-circle" : "alert-circle"}
                    size={16}
                    color={positivo ? "#22C55E" : "#FF6B00"}
                  />
                  <Text style={styles.scoreRaioXText}>{motivo.texto}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="wallet-outline" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Caixa do Mês Atual</Text>
        <TouchableOpacity style={styles.sectionActionLink} onPress={() => navigation.navigate("Recebimentos")}>
          <Text style={styles.sectionActionLinkText}>Recebimentos</Text>
          <Ionicons name="chevron-forward" size={14} color="#FF6B00" />
        </TouchableOpacity>
      </View>

      <View style={styles.kpiGrid}>
        <TouchableOpacity style={styles.kpiBox} onPress={() => navigation.navigate("Recebimentos")} activeOpacity={0.8}>
          <View style={[styles.kpiIconBg, { backgroundColor: "rgba(255, 107, 0, 0.14)" }]}>
            <Ionicons name="bar-chart" size={16} color="#FF6B00" />
          </View>
          <Text style={styles.kpiLabel} numberOfLines={1}>
            Previsto
          </Text>
          <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>
            {formatarMoeda(kpis?.receita_total)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.kpiBox} onPress={() => navigation.navigate("Recebimentos")} activeOpacity={0.8}>
          <View style={[styles.kpiIconBg, { backgroundColor: "rgba(0, 230, 118, 0.14)" }]}>
            <Ionicons name="checkmark-circle" size={16} color="#00E676" />
          </View>
          <Text style={styles.kpiLabel} numberOfLines={1}>
            Recebido
          </Text>
          <Text
            style={[styles.kpiValue, { color: "#00E676" }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
          >
            {formatarMoeda(kpis?.receita_recebida)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.kpiBox} onPress={() => navigation.navigate("Recebimentos")} activeOpacity={0.8}>
          <View style={[styles.kpiIconBg, { backgroundColor: "rgba(255, 255, 255, 0.08)" }]}>
            <Ionicons name="time" size={16} color="#E4E4E7" />
          </View>
          <Text style={styles.kpiLabel} numberOfLines={1}>
            A Vencer
          </Text>
          <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>
            {formatarMoeda(kpis?.receita_pendente)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiBox, (kpis?.receita_atraso || 0) > 0 && { borderColor: "rgba(255, 59, 48, 0.45)" }]}
          onPress={() => navigation.navigate("Recebimentos")}
          activeOpacity={0.8}
        >
          <View style={[styles.kpiIconBg, { backgroundColor: "rgba(255, 59, 48, 0.14)" }]}>
            <Ionicons name="alert-circle" size={16} color="#FF3B30" />
          </View>
          <Text style={styles.kpiLabel} numberOfLines={1}>
            Em Atraso
          </Text>
          <Text
            style={[styles.kpiValue, { color: (kpis?.receita_atraso || 0) > 0 ? "#FF3B30" : "#FFF" }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
          >
            {formatarMoeda(kpis?.receita_atraso)}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="analytics" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Evolução Recebida (6 meses)</Text>
      </View>
      <View style={[styles.mrrCard, { paddingHorizontal: 14, paddingVertical: 20 }]}>
        {faturamentoMaximo > 0 ? (
          <>
            <BarChart
              data={chartData}
              width={chartWidth}
              height={175}
              maxValue={maxValueY}
              barWidth={width <= 360 ? 20 : 26}
              spacing={width <= 360 ? 12 : 18}
              roundedTop
              isAnimated
              animationDuration={850}
              yAxisColor="#2A2A2E"
              xAxisColor="#2A2A2E"
              yAxisThickness={1}
              xAxisThickness={1}
              yAxisTextStyle={{ color: "#888", fontSize: 10 }}
              noOfSections={4}
              showGradient
              showReferenceLine1={valorLinhaReferencia > 0}
              referenceLine1Position={valorLinhaReferencia}
              referenceLine1Config={{
                color: valorMeta ? "#FF6B00" : "#00E676",
                dashWidth: 4,
                dashGap: 4,
                thickness: 2,
              }}
              formatYLabel={(label) => {
                const val = Number(label);
                return val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0);
              }}
              renderTooltip={(item: any) => {
                const faltam = Math.max(0, valorLinhaReferencia - Number(item.value || 0));
                return (
                  <View style={styles.chartTooltip}>
                    <Text style={styles.chartTooltipVal}>{formatarMoeda(item.value)}</Text>
                    <Text style={{ color: faltam > 0 ? "#FF6B00" : "#00E676", fontSize: 10, fontWeight: "800" }}>
                      {faltam > 0 ? `Faltam ${formatarMoeda(faltam)}` : "Meta batida!"}
                    </Text>
                  </View>
                );
              }}
            />
            <View style={styles.chartLegendRow}>
              <View style={[styles.chartLegendLine, { backgroundColor: valorMeta ? "#FF6B00" : "#00E676" }]} />
              <Text style={styles.chartLegendText}>
                {valorMeta ? `Linha de Meta: ${formatarMoeda(valorMeta)}` : `Recorde Atual: ${formatarMoeda(faturamentoMaximo)}`}
              </Text>
            </View>
          </>
        ) : (
          <View style={{ height: 150, justifyContent: "center", alignItems: "center" }}>
            <Ionicons name="stats-chart-outline" size={38} color="#333" style={{ marginBottom: 10 }} />
            <Text style={{ color: "#888", fontSize: 12, textAlign: "center" }}>
              Os pagamentos confirmados nos últimos 6 meses aparecerão aqui automaticamente.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="pie-chart" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Mix de Receita (Escala)</Text>
      </View>
      <View style={styles.distContainer}>
        {totalDist === 0 ? (
          <Text style={{ color: "#888", textAlign: "center", fontSize: 12 }}>
            Nenhum contrato ativo ainda para calcular o mix de modalidades.
          </Text>
        ) : (
          <>
            <View style={styles.stackedBar}>
              {pctConsultoria > 0 && <View style={{ width: `${pctConsultoria}%`, backgroundColor: "#FF6B00" }} />}
              {pctPresencial > 0 && <View style={{ width: `${pctPresencial}%`, backgroundColor: "#00E676" }} />}
            </View>
            <View style={styles.distLegendContainer}>
              <View style={styles.distLegendItem}>
                <View style={styles.distLegendLeft}>
                  <View style={[styles.distDot, { backgroundColor: "#FF6B00" }]} />
                  <Text style={styles.distLabel}>Consultoria Online ({qtdConsultoria})</Text>
                </View>
                <Text style={styles.distValue}>
                  {formatarMoeda(receitaConsultoria)} • {pctConsultoria.toFixed(0)}%
                </Text>
              </View>
              <View style={styles.distLegendItem}>
                <View style={styles.distLegendLeft}>
                  <View style={[styles.distDot, { backgroundColor: "#00E676" }]} />
                  <Text style={styles.distLabel}>Presencial ({qtdPresencial})</Text>
                </View>
                <Text style={styles.distValue}>
                  {formatarMoeda(receitaPresencial)} • {pctPresencial.toFixed(0)}%
                </Text>
              </View>
            </View>
          </>
        )}
      </View>

      <View style={styles.sectionTitleRow}>
        <Ionicons name="shield-half-outline" size={18} color="#FF6B00" />
        <Text style={styles.sectionTitle}>Radar de Retenção</Text>
      </View>
      <View style={styles.cardPadrao}>
        {alunosRisco.length === 0 ? (
          <View style={styles.emptyInlineBox}>
            <Ionicons name="checkmark-done-circle" size={24} color="#00E676" />
            <Text style={styles.emptyInlineText}>
              Nenhum aluno em risco de evasão detectado no momento. Excelente acompanhamento!
            </Text>
          </View>
        ) : (
          alunosRisco.map((item, idx) => {
            const cor = getCorPrioridade(item.prioridade);
            const labelPrioridade =
              item.prioridade === "alta" ? "ALTA" : item.prioridade === "media" ? "MÉDIA" : "ATENÇÃO";
            return (
              <TouchableOpacity
                key={`${item.conexao_id}-${idx}`}
                style={[
                  styles.riscoCard,
                  { borderLeftColor: cor },
                  idx === alunosRisco.length - 1 && { marginBottom: 0 },
                ]}
                onPress={() => abrirFichaAluno(item)}
                activeOpacity={0.78}
              >
                <View style={styles.riscoTopRow}>
                  <View style={styles.riscoLeftCol}>
                    <View style={styles.riscoNomeRow}>
                      <Text style={styles.riscoNome} numberOfLines={1}>
                        {item.nome}
                      </Text>
                      <View style={[styles.riscoPrioridadePill, { backgroundColor: `${cor}1F`, borderColor: `${cor}55` }]}>
                        <Text style={[styles.riscoPrioridadeText, { color: cor }]}>{labelPrioridade}</Text>
                      </View>
                    </View>
                    <Text style={[styles.riscoMotivo, { color: cor }]} numberOfLines={2}>
                      {item.motivo}
                    </Text>
                  </View>

                  <View style={styles.riscoRightCol}>
                    <Text style={styles.riscoValor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      {formatarMoeda(item.valor_mensal)}
                    </Text>
                    <View style={styles.riscoAcaoPill}>
                      <Text style={styles.riscoAcaoHint}>Abrir ficha</Text>
                      <Ionicons name="chevron-forward" size={12} color="#FF6B00" />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </View>
  );
}