import React, { useMemo, useState } from "react";
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-gifted-charts";
import {
  calcularDeltaIndicador,
  formatarDataBR,
  formatarLabelGraficoData,
  formatarNumeroBR,
  obterMassaMagra,
  obterMassaMuscularEsqueletica,
  parseDataLocalSegura,
  parseNumeroBr,
} from "../../domain/avaliacaoFisica/calculations";
import { AvaliacaoFisicaRecord } from "../../domain/avaliacaoFisica/types";
import { theme } from "../../theme/theme";

type MetricaGrafico = "peso" | "gordura" | "mme" | "massa_magra";
type PeriodoGrafico = "1M" | "3M" | "6M" | "TUDO";

interface PontoGrafico {
  value: number;
  label: string;
  dataPointText: string;
  dataIso: string;
  tipo: string;
}

interface EvolucaoCorporalChartProps {
  avaliacoes: AvaliacaoFisicaRecord[];
  metaPeso?: number | null;
  larguraDesconto?: number;
}

const METRICAS: Array<{ id: MetricaGrafico; label: string; unidade: string; cor: string }> = [
  { id: "peso", label: "Peso", unidade: "kg", cor: theme.colors.primary },
  { id: "gordura", label: "Gordura %", unidade: "%", cor: "#FF6B00" },
  { id: "mme", label: "M. Muscular", unidade: "kg", cor: "#00E676" },
  { id: "massa_magra", label: "M. Magra", unidade: "kg", cor: "#38BDF8" },
];

const PERIODOS: PeriodoGrafico[] = ["1M", "3M", "6M", "TUDO"];

export function EvolucaoCorporalChart({
  avaliacoes,
  metaPeso,
  larguraDesconto = 104,
}: EvolucaoCorporalChartProps) {
  const [metrica, setMetrica] = useState<MetricaGrafico>("peso");
  const [periodo, setPeriodo] = useState<PeriodoGrafico>("TUDO");
  const [pontoFocado, setPontoFocado] = useState<PontoGrafico | null>(null);

  const metaConfig = METRICAS.find((m) => m.id === metrica) || METRICAS[0];
  const chartWidth = Math.max(220, Dimensions.get("window").width - larguraDesconto);

  const trocarMetrica = (nova: MetricaGrafico) => {
    setMetrica(nova);
    setPontoFocado(null);
  };

  const trocarPeriodo = (novo: PeriodoGrafico) => {
    setPeriodo(novo);
    setPontoFocado(null);
  };

  const pontos = useMemo<PontoGrafico[]>(() => {
    const hoje = new Date();
    let dataLimite: Date | null = null;
    if (periodo !== "TUDO") {
      const meses = periodo === "1M" ? 1 : periodo === "3M" ? 3 : 6;
      dataLimite = new Date(hoje.getFullYear(), hoje.getMonth() - meses, hoje.getDate(), 0, 0, 0);
    }

    const cronologicas = [...(avaliacoes || [])]
      .sort((a, b) => {
        const da = parseDataLocalSegura(a.data_registro || a.created_at)?.getTime() || 0;
        const db = parseDataLocalSegura(b.data_registro || b.created_at)?.getTime() || 0;
        return da - db;
      })
      .filter((av) => {
        if (!dataLimite) return true;
        const dt = parseDataLocalSegura(av.data_registro || av.created_at);
        return dt ? dt >= dataLimite : false;
      });

    const lista: PontoGrafico[] = [];

    cronologicas.forEach((av) => {
      let valor: number | null = null;
      if (metrica === "peso") valor = parseNumeroBr(av.peso);
      else if (metrica === "gordura") valor = parseNumeroBr(av.percentual_gordura);
      else if (metrica === "mme") valor = obterMassaMuscularEsqueletica(av).valor;
      else if (metrica === "massa_magra") valor = obterMassaMagra(av).valor;

      if (valor !== null) {
        lista.push({
          value: Number(valor.toFixed(1)),
          label: formatarLabelGraficoData(av.data_registro || av.created_at),
          dataPointText: formatarNumeroBR(valor, 1),
          dataIso: av.data_registro,
          tipo: String(av.tipo_avaliacao || "bioimpedancia").toLowerCase(),
        });
      }
    });

    return lista;
  }, [avaliacoes, metrica, periodo]);

  const tiposNoGrafico = useMemo(() => new Set(pontos.map((p) => p.tipo)), [pontos]);
  const misturaMetodos = metrica === "gordura" && tiposNoGrafico.size > 1;

  const resumoStats = useMemo(() => {
    if (pontos.length === 0) return null;
    const vals = pontos.map((p) => p.value);
    return {
      inicial: pontos[0].value,
      atual: pontos[pontos.length - 1].value,
      minimo: Math.min(...vals),
      maximo: Math.max(...vals),
    };
  }, [pontos]);

  const tendencia = useMemo(() => {
    if (pontos.length < 2) return null;
    const primeiro = pontos[0].value;
    const ultimo = pontos[pontos.length - 1].value;

    let regra: "maior_melhor" | "menor_melhor" | "neutro" = "neutro";
    if (metrica === "gordura") regra = "menor_melhor";
    else if (metrica === "mme" || metrica === "massa_magra") regra = "maior_melhor";
    else if (metrica === "peso" && metaPeso && Math.abs(metaPeso - primeiro) > 0.3) {
      regra = metaPeso < primeiro ? "menor_melhor" : "maior_melhor";
    }

    return calcularDeltaIndicador(ultimo, primeiro, ` ${metaConfig.unidade}`, regra, 1);
  }, [pontos, metrica, metaPeso, metaConfig.unidade]);

  const escalaY = useMemo(() => {
    if (pontos.length < 2) return { offset: 0, maxRange: 10 };
    const vals = pontos.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const amplitude = Math.max(max - min, 1);
    const margem = Math.max(amplitude * 0.28, 0.9);
    const offset = Math.max(0, Math.floor((min - margem) * 10) / 10);
    const topo = Math.ceil((max + margem) * 10) / 10;
    return { offset, maxRange: Math.max(1.2, Number((topo - offset).toFixed(1))) };
  }, [pontos]);

  // Se houver até 5 pontos, distribui perfeitamente na largura; se houver mais (ex.: "TUDO"), habilita scroll suave sem esmagar rótulos
  const spacingDinamico = useMemo(() => {
    if (pontos.length <= 1) return 60;
    if (pontos.length <= 5) {
      return Math.max(58, Math.floor((chartWidth - 52) / (pontos.length - 1)));
    }
    return 64;
  }, [pontos.length, chartWidth]);

  return (
    <View style={s.card}>
      <View style={s.topRow}>
        <View>
          <Text style={s.kicker}>EVOLUÇÃO TEMPORAL • {pontos.length} {pontos.length === 1 ? "REGISTRO" : "REGISTROS"}</Text>
          <Text style={s.title}>{metaConfig.label}</Text>
        </View>

        {tendencia?.disponivel && tendencia.texto ? (
          <View style={[s.trendPill, { backgroundColor: `${tendencia.cor}1A`, borderColor: `${tendencia.cor}55` }]}>
            <Ionicons
              name={
                tendencia.direcao === "subiu"
                  ? "trending-up"
                  : tendencia.direcao === "caiu"
                    ? "trending-down"
                    : "remove"
              }
              size={13}
              color={tendencia.cor}
            />
            <Text style={[s.trendText, { color: tendencia.cor }]}>{tendencia.texto}</Text>
          </View>
        ) : null}
      </View>

      <View style={s.metricRow}>
        {METRICAS.map((item) => {
          const ativo = metrica === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.metricChip, ativo && { backgroundColor: `${item.cor}1E`, borderColor: item.cor }]}
              onPress={() => trocarMetrica(item.id)}
              activeOpacity={0.8}
            >
              <Text style={[s.metricChipText, ativo && { color: item.cor, fontWeight: "900" }]} numberOfLines={1}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {resumoStats && pontos.length >= 2 ? (
        <View style={s.statsStrip}>
          <View style={s.statCell}>
            <Text style={s.statLbl}>INICIAL</Text>
            <Text style={s.statVal}>{formatarNumeroBR(resumoStats.inicial)}</Text>
          </View>
          <View style={s.statDiv} />
          <View style={s.statCell}>
            <Text style={s.statLbl}>ATUAL</Text>
            <Text style={[s.statVal, { color: metaConfig.cor }]}>{formatarNumeroBR(resumoStats.atual)}</Text>
          </View>
          <View style={s.statDiv} />
          <View style={s.statCell}>
            <Text style={s.statLbl}>MÍN / MÁX</Text>
            <Text style={s.statVal}>
              {formatarNumeroBR(resumoStats.minimo)}–{formatarNumeroBR(resumoStats.maximo)}
            </Text>
          </View>
          {metrica === "peso" && metaPeso ? (
            <>
              <View style={s.statDiv} />
              <View style={s.statCell}>
                <Text style={s.statLbl}>META</Text>
                <Text style={[s.statVal, { color: "#00E676" }]}>{formatarNumeroBR(metaPeso)}</Text>
              </View>
            </>
          ) : null}
        </View>
      ) : null}

      {pontoFocado ? (
        <View style={[s.focusBanner, { borderColor: `${metaConfig.cor}55` }]}>
          <Text style={s.focusDate}>{formatarDataBR(pontoFocado.dataIso)}</Text>
          <Text style={[s.focusVal, { color: metaConfig.cor }]}>
            {formatarNumeroBR(pontoFocado.value)} {metaConfig.unidade}
          </Text>
        </View>
      ) : null}

      {pontos.length >= 2 ? (
        <View style={s.chartBox}>
          <LineChart
            key={`${metrica}-${periodo}-${pontos.length}`}
            data={pontos}
            width={chartWidth}
            height={160}
            spacing={spacingDinamico}
            initialSpacing={24}
            endSpacing={28}
            scrollToEnd={pontos.length > 5}
            yAxisOffset={escalaY.offset}
            maxValue={escalaY.maxRange}
            thickness={3}
            color={metaConfig.cor}
            textColor="#FFFFFF"
            textFontSize={10.5}
            textShiftY={-10}
            textShiftX={-4}
            noOfSections={3}
            rulesColor="rgba(255,255,255,0.06)"
            rulesType="dashed"
            hideYAxisText
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor="#252532"
            xAxisLabelTextStyle={{ color: "#8E8E93", fontSize: 10, fontWeight: "700" }}
            labelsExtraHeight={6}
            dataPointsColor={metaConfig.cor}
            dataPointsRadius={5}
            focusEnabled
            showStripOnFocus
            stripColor={`${metaConfig.cor}38`}
            focusedDataPointColor="#FFFFFF"
            focusedDataPointRadius={6.5}
            onFocus={(item: any) => setPontoFocado(item)}
            curved
            areaChart
            startFillColor={`${metaConfig.cor}44`}
            endFillColor={`${metaConfig.cor}02`}
          />
        </View>
      ) : pontos.length === 1 ? (
        <View style={s.guardBox}>
          <View style={s.guardTop}>
            <Ionicons name="flag-outline" size={16} color={metaConfig.cor} />
            <Text style={[s.guardKicker, { color: metaConfig.cor }]}>LINHA DE BASE REGISTRADA</Text>
          </View>
          <Text style={s.guardBigVal}>
            {formatarNumeroBR(pontos[0].value, 1)} <Text style={s.guardUnit}>{metaConfig.unidade}</Text>
          </Text>
          <Text style={s.guardSub}>
            Medido em {formatarDataBR(pontos[0].dataIso)}. O gráfico de tendência será traçado automaticamente a partir
            da 2ª avaliação neste indicador.
          </Text>
        </View>
      ) : (
        <View style={s.guardBox}>
          <Ionicons name="analytics-outline" size={22} color="#52525B" />
          <Text style={[s.guardSub, { marginTop: 6, textAlign: "center" }]}>
            Sem medições de {metaConfig.label.toLowerCase()} no período selecionado ({periodo}).
          </Text>
        </View>
      )}

      {misturaMetodos ? (
        <View style={s.warnRow}>
          <Ionicons name="information-circle-outline" size={14} color="#FFD700" />
          <Text style={s.warnText}>
            A curva inclui métodos diferentes (ex.: Bioimpedância e Adipometria), que podem ter pequenas variações entre
            si.
          </Text>
        </View>
      ) : null}

      <View style={s.periodRow}>
        {PERIODOS.map((p) => {
          const ativo = periodo === p;
          return (
            <TouchableOpacity
              key={p}
              style={[s.periodBtn, ativo && s.periodBtnActive]}
              onPress={() => trocarPeriodo(p)}
              activeOpacity={0.8}
            >
              <Text style={[s.periodText, ativo && s.periodTextActive]}>{p}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: "#0B0B11",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.28)",
    marginBottom: 18,
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  kicker: { color: theme.colors.primary, fontSize: 9.5, fontWeight: "900", letterSpacing: 1 },
  title: { color: "#FFF", fontSize: 16, fontWeight: "900", marginTop: 2 },
  trendPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
  },
  trendText: { fontSize: 11, fontWeight: "900" },

  metricRow: { flexDirection: "row", gap: 6, marginBottom: 12 },
  metricChip: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: "#13131C",
    borderWidth: 1,
    borderColor: "#232332",
    alignItems: "center",
  },
  metricChipText: { color: "#8E8E93", fontSize: 10.5, fontWeight: "700" },

  statsStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111119",
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: "#1F1F2E",
    marginBottom: 10,
  },
  statCell: { flex: 1, alignItems: "center" },
  statLbl: { color: "#71717A", fontSize: 8.5, fontWeight: "900", letterSpacing: 0.5 },
  statVal: { color: "#FFF", fontSize: 12.5, fontWeight: "900", marginTop: 2 },
  statDiv: { width: 1, height: 22, backgroundColor: "rgba(255,255,255,0.08)" },

  focusBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#141420",
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    marginBottom: 8,
  },
  focusDate: { color: "#D4D4D8", fontSize: 11, fontWeight: "700" },
  focusVal: { fontSize: 12.5, fontWeight: "900" },

  chartBox: { alignItems: "center", paddingTop: 12, paddingBottom: 4, overflow: "hidden" },

  guardBox: {
    backgroundColor: "#111119",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1F1F2E",
    alignItems: "center",
    marginVertical: 4,
  },
  guardTop: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  guardKicker: { fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  guardBigVal: { color: "#FFF", fontSize: 24, fontWeight: "900", marginBottom: 6 },
  guardUnit: { color: "#8E8E93", fontSize: 13, fontWeight: "700" },
  guardSub: { color: "#8E8E93", fontSize: 11.5, lineHeight: 17, textAlign: "center" },

  warnRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: "rgba(255, 215, 0, 0.08)",
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
    marginTop: 10,
  },
  warnText: { color: "#E4E4E7", fontSize: 10.5, lineHeight: 15, flex: 1 },

  periodRow: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 12 },
  periodBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: "#13131C",
    borderWidth: 1,
    borderColor: "#222230",
  },
  periodBtnActive: { backgroundColor: "rgba(255, 107, 0, 0.16)", borderColor: theme.colors.primary },
  periodText: { color: "#8E8E93", fontSize: 10.5, fontWeight: "800" },
  periodTextActive: { color: theme.colors.primary, fontWeight: "900" },
});