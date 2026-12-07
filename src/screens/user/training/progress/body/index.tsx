import React, { useMemo } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { CorpoAnatomicoSvg } from "../../../../../components/physical-assessment/anatomical-body-svg";
import { Text } from "../../../../../components/ui/text";
import {
  formatarDataBR,
  formatarDataCurtaBR,
  formatarNumeroBR,
  parseNumeroBr,
} from "../../../../../domain/avaliacao-fisica/calculations";
import { DeltaIndicador } from "../../../../../domain/avaliacao-fisica/types";
import { theme } from "../../../../../theme/theme";
import { fontScale, scale } from "../../../../../utils/responsive";

const BADGE_METODO: Record<string, { label: string; cor: string }> = {
  bioimpedancia: { label: "BIO", cor: "#FF6B00" },
  adipometria: { label: "ADIPO", cor: "#38BDF8" },
  perimetria: { label: "MEDIDAS", cor: "#A855F7" },
  completa: { label: "COMPLETA", cor: "#00E676" },
};

const getTagAvaliacao = (av: any) => {
  const tipo = String(av?.tipo_avaliacao || "bioimpedancia").toLowerCase();
  const origem = String(av?.origem_leitura || "manual").toLowerCase();
  const base = BADGE_METODO[tipo] || BADGE_METODO.bioimpedancia;
  if (origem.startsWith("ia")) return { label: `${base.label} IA`, cor: "#00E676" };
  return base;
};

const CardCorpoAluno = ({
  titulo,
  valor,
  unidade,
  delta,
  icone,
  descricao,
  destaqueCor = "#FFF",
}: {
  titulo: string;
  valor: string;
  unidade: string;
  delta?: DeltaIndicador;
  icone: any;
  descricao: string;
  destaqueCor?: string;
}) => (
  <View style={cs.metricCard}>
    <View style={cs.metricTop}>
      <View style={cs.metricTitleRow}>
        <Ionicons name={icone} size={14} color={theme.colors.primary} style={{ marginRight: 5 }} />
        <Text style={cs.metricTitle} numberOfLines={1} adjustsFontSizeToFit>
          {titulo}
        </Text>
      </View>
      {delta?.disponivel && delta.texto ? (
        <View style={[cs.deltaBadge, { backgroundColor: `${delta.cor}1A`, borderColor: `${delta.cor}55` }]}>
          <Text style={[cs.deltaText, { color: delta.cor }]} numberOfLines={1} adjustsFontSizeToFit>
            {delta.texto}
          </Text>
        </View>
      ) : null}
    </View>

    <View style={cs.metricValRow}>
      <Text style={[cs.metricVal, { color: destaqueCor }]} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      {unidade ? <Text style={cs.metricUnit}>{unidade}</Text> : null}
    </View>

    <Text style={cs.metricSub} numberOfLines={2}>
      {descricao}
    </Text>
  </View>
);

export function MeuCorpoAluno({
  avaliacoes,
  indiceSelecionado,
  setIndiceSelecionado,
  bioAtual,
  bioAnterior,
  comparacaoAtual,
  metadataAtual,
  segmentarAtual,
  segmentarAnterior,
  perimetriaAtual,
  mmeAtual,
  massaMagraAtual,
  massaGordaAtual,
  imcAtual,
  rcqAtual,
  tipoSegmentar,
  setTipoSegmentar,
  onImportarBio,
  onAbrirLaudoOriginal,
  isAutonomo = false,
}: any) {
  const { width: windowWidth } = useWindowDimensions();
  const temTmb = parseNumeroBr(bioAtual?.taxa_metabolica_basal) !== null;
  const measurePillWidth = Math.max(120, Math.floor((windowWidth - scale(16) * 2 - scale(16) * 2 - 2 - 8) / 2));

  const medidasPrincipais = useMemo(
    () =>
      [
        { lbl: "Ombros", val: perimetriaAtual?.ombros },
        { lbl: "Tórax", val: perimetriaAtual?.torax },
        { lbl: "Cintura", val: perimetriaAtual?.cintura },
        { lbl: "Abdômen", val: perimetriaAtual?.abdomen },
        { lbl: "Quadril", val: perimetriaAtual?.quadril },
        { lbl: "Braço Dir.", val: perimetriaAtual?.braco_dir_relaxado },
        { lbl: "Braço Esq.", val: perimetriaAtual?.braco_esq_relaxado },
        { lbl: "Coxa Dir.", val: perimetriaAtual?.coxa_dir },
        { lbl: "Coxa Esq.", val: perimetriaAtual?.coxa_esq },
        { lbl: "Panturrilha Dir.", val: perimetriaAtual?.panturrilha_dir },
        { lbl: "Panturrilha Esq.", val: perimetriaAtual?.panturrilha_esq },
      ].filter((item) => parseNumeroBr(item.val) !== null),
    [perimetriaAtual]
  );

  return (
    <View style={cs.container}>
      <TouchableOpacity style={cs.btnEnviarBio} onPress={onImportarBio} activeOpacity={0.82}>
        <View style={cs.btnEnviarBioIcon}>
          <Ionicons name="sparkles-outline" size={18} color={theme.colors.primary} />
        </View>
        <View style={cs.btnEnviarBioTextWrap}>
          <Text style={cs.btnEnviarBioTitle} numberOfLines={2}>
            Enviar minha Bioimpedância (IA)
          </Text>
          <Text style={cs.btnEnviarBioSub} numberOfLines={2}>
            {isAutonomo
              ? "Importe PDF ou foto do exame para acompanhar sua evolução corporal"
              : "Importe PDF ou foto do exame e compartilhe com seu personal"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.colors.primary} />
      </TouchableOpacity>

      {avaliacoes.length > 0 ? (
        <View style={cs.historyWrap}>
          <View style={cs.historyHeader}>
            <Text style={cs.historyLabel} numberOfLines={1}>
              SUAS AVALIAÇÕES ({avaliacoes.length})
            </Text>
            <Text style={cs.compareHint} numberOfLines={1}>
              {bioAnterior
                ? `Comparando com ${formatarDataCurtaBR(bioAnterior.data_registro)}`
                : "Ponto de partida"}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={cs.historyScroll}>
            {avaliacoes.map((item: any, idx: number) => {
              const selecionada = idx === indiceSelecionado;
              const tag = getTagAvaliacao(item);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[cs.historyPill, selecionada && cs.historyPillActive]}
                  onPress={() => setIndiceSelecionado(idx)}
                  activeOpacity={0.78}
                >
                  <View style={cs.historyPillTop}>
                    <Text style={[cs.historyPillDate, selecionada && cs.historyPillDateActive]}>
                      {formatarDataCurtaBR(item.data_registro)}
                    </Text>
                    <View style={[cs.methodDot, { backgroundColor: tag.cor }]} />
                  </View>
                  <Text style={[cs.historyPillSub, selecionada && cs.historyPillSubActive]}>
                    {formatarNumeroBR(item.peso)} kg • {tag.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View style={cs.emptyCard}>
          <Ionicons name="body-outline" size={28} color={theme.colors.primary} />
          <Text style={cs.emptyTitle}>Nenhuma avaliação corporal ainda</Text>
          <Text style={cs.emptySub}>
            {isAutonomo
              ? "Importe seu exame de bioimpedância acima para iniciar seu histórico corporal."
              : "Você pode importar seu exame de bioimpedância acima ou aguardar a avaliação do seu personal."}
          </Text>
        </View>
      )}

      {comparacaoAtual?.recomposicaoDetectada ? (
        <View style={cs.recompBanner}>
          <Ionicons name="sparkles" size={16} color="#00E676" />
          <Text style={cs.recompText}>
            Excelente evolução! Você reduziu gordura e ganhou massa muscular — isso é Recomposição Corporal.
          </Text>
        </View>
      ) : null}

      {bioAtual ? (
        <View style={cs.refBar}>
          <View style={cs.refTextWrap}>
            <Text style={cs.refTitle} numberOfLines={1} adjustsFontSizeToFit>
              Avaliação de {formatarDataBR(bioAtual.data_registro)}
            </Text>
            <Text style={cs.refSub} numberOfLines={2}>
              {metadataAtual?.fabricante ? `${metadataAtual.fabricante} • ` : ""}
              {getTagAvaliacao(bioAtual).label}
              {metadataAtual?.objetivo_avaliacao ? ` • Foco: ${metadataAtual.objetivo_avaliacao}` : ""}
            </Text>
          </View>
          {bioAtual.arquivo_bioimpedancia_url ? (
            <TouchableOpacity
              style={cs.btnLaudo}
              onPress={() => onAbrirLaudoOriginal(bioAtual.arquivo_bioimpedancia_url)}
              activeOpacity={0.8}
            >
              <Ionicons name="document-text-outline" size={14} color={theme.colors.primary} />
              <Text style={cs.btnLaudoText}>Ver Laudo</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <Text style={cs.sectionTitle}>Composição e Fisiologia</Text>

      <View style={cs.gridRow}>
        <CardCorpoAluno
          icone="scale-outline"
          titulo="PESO"
          valor={formatarNumeroBR(bioAtual?.peso)}
          unidade="kg"
          delta={comparacaoAtual?.peso}
          descricao={
            imcAtual?.valor
              ? `IMC ${formatarNumeroBR(imcAtual.valor)} • ${imcAtual.classificacao}`
              : "Peso registrado na avaliação"
          }
        />
        <CardCorpoAluno
          icone="pie-chart"
          titulo="GORDURA"
          valor={formatarNumeroBR(bioAtual?.percentual_gordura)}
          unidade="%"
          delta={comparacaoAtual?.gorduraPct}
          destaqueCor={theme.colors.primary}
          descricao={
            massaGordaAtual?.valor !== null
              ? `Massa gorda: ${formatarNumeroBR(massaGordaAtual.valor)} kg`
              : "Percentual de gordura corporal"
          }
        />
      </View>

      <View style={cs.gridRow}>
        <CardCorpoAluno
          icone="fitness"
          titulo="M. MUSCULAR"
          valor={formatarNumeroBR(mmeAtual?.valor)}
          unidade="kg"
          delta={comparacaoAtual?.massaMuscular}
          destaqueCor="#00E676"
          descricao={mmeAtual?.valor !== null ? "Seus músculos esqueléticos" : "Disponível em Bioimpedância"}
        />
        <CardCorpoAluno
          icone="body-outline"
          titulo="MASSA MAGRA"
          valor={formatarNumeroBR(massaMagraAtual?.valor)}
          unidade="kg"
          delta={comparacaoAtual?.massaMagra}
          destaqueCor="#38BDF8"
          descricao="Todo o seu peso livre de gordura"
        />
      </View>

      <View style={cs.gridRow}>
        <CardCorpoAluno
          icone="water"
          titulo="ÁGUA CORPORAL"
          valor={formatarNumeroBR(bioAtual?.agua_corporal)}
          unidade="L"
          delta={comparacaoAtual?.aguaCorporal}
          descricao={
            parseNumeroBr(bioAtual?.agua_corporal) !== null
              ? "Essencial para energia e recuperação"
              : "Não medida nesta avaliação"
          }
        />
        <CardCorpoAluno
          icone="warning"
          titulo="GORD. VISCERAL"
          valor={formatarNumeroBR(bioAtual?.gordura_visceral, 0)}
          unidade="lvl"
          delta={comparacaoAtual?.gorduraVisceral}
          descricao={
            parseNumeroBr(bioAtual?.gordura_visceral) !== null
              ? "Gordura interna próxima aos órgãos"
              : "Não medida nesta avaliação"
          }
        />
      </View>

      <View style={[cs.tmbCard, !temTmb && cs.tmbCardEmpty]}>
        <View style={cs.tmbIconBg}>
          <Ionicons name="flame" size={26} color={temTmb ? theme.colors.primary : "#52525B"} />
        </View>
        <View style={cs.tmbBody}>
          <View style={cs.tmbTopRow}>
            <Text style={[cs.tmbKicker, !temTmb && { color: "#71717A" }]} numberOfLines={1} adjustsFontSizeToFit>
              TAXA METABÓLICA BASAL
            </Text>
            {temTmb && comparacaoAtual?.tmb?.disponivel && comparacaoAtual.tmb.texto ? (
              <View
                style={[
                  cs.deltaBadge,
                  { backgroundColor: `${comparacaoAtual.tmb.cor}1A`, borderColor: `${comparacaoAtual.tmb.cor}55` },
                ]}
              >
                <Text style={[cs.deltaText, { color: comparacaoAtual.tmb.cor }]} numberOfLines={1}>
                  {comparacaoAtual.tmb.texto}
                </Text>
              </View>
            ) : null}
          </View>

          {temTmb ? (
            <>
              <View style={cs.metricValRow}>
                <Text style={cs.tmbVal} numberOfLines={1} adjustsFontSizeToFit>
                  {formatarNumeroBR(bioAtual?.taxa_metabolica_basal, 0)}
                </Text>
                <Text style={cs.metricUnit}>kcal/dia</Text>
              </View>
              <Text style={cs.tmbSub}>
                Gasto energético em repouso • Medido em {formatarDataBR(bioAtual?.data_registro)}
              </Text>
            </>
          ) : (
            <Text style={cs.tmbEmpty}>
              Não informada nesta avaliação. Aparece automaticamente quando medida em exame de bioimpedância.
            </Text>
          )}
        </View>
      </View>

      <Text style={cs.sectionTitle}>Análise Segmentar</Text>
      <CorpoAnatomicoSvg
        segmentarAtual={segmentarAtual}
        segmentarAnterior={segmentarAnterior}
        tipoSegmentar={tipoSegmentar}
        onChangeTipo={setTipoSegmentar}
        modo="aluno"
      />

      {medidasPrincipais.length > 0 ? (
        <View style={cs.extraCard}>
          <View style={cs.extraHeader}>
            <MaterialCommunityIcons name="tape-measure" size={18} color={theme.colors.primary} />
            <Text style={cs.extraTitle}>Suas Medidas Corporais</Text>
            {rcqAtual?.valor !== null ? (
              <View style={[cs.deltaBadge, { backgroundColor: `${rcqAtual.cor}1A`, borderColor: `${rcqAtual.cor}55` }]}>
                <Text style={[cs.deltaText, { color: rcqAtual.cor }]}>RCQ {formatarNumeroBR(rcqAtual.valor, 2)}</Text>
              </View>
            ) : null}
          </View>
          <View style={cs.chipsGrid}>
            {medidasPrincipais.map((m) => (
              <View key={m.lbl} style={[cs.measurePill, { width: measurePillWidth }]}>
                <Text style={cs.measureLbl} numberOfLines={1} adjustsFontSizeToFit>
                  {m.lbl}
                </Text>
                <Text style={cs.measureVal} numberOfLines={1}>
                  {formatarNumeroBR(m.val)} cm
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const cs = StyleSheet.create({
  container: { paddingHorizontal: scale(16), paddingBottom: 42 },

  btnEnviarBio: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 107, 0, 0.08)",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1.2,
    borderColor: "rgba(255, 107, 0, 0.45)",
    marginBottom: 16,
  },
  btnEnviarBioIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
    flexShrink: 0,
  },
  btnEnviarBioTextWrap: { flex: 1, minWidth: 0, marginRight: 6 },
  btnEnviarBioTitle: { color: "#FFF", fontSize: fontScale(13.5), fontWeight: "900" },
  btnEnviarBioSub: { color: "#A1A1AA", fontSize: fontScale(11), marginTop: 2 },

  historyWrap: { marginBottom: 14 },
  historyHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  historyLabel: { color: "#8E8E93", fontSize: fontScale(10), fontWeight: "900", letterSpacing: 0.9, flexShrink: 1 },
  compareHint: { color: "#71717A", fontSize: fontScale(11), fontWeight: "600", flexShrink: 1 },
  historyScroll: { gap: 8, paddingVertical: 2 },
  historyPill: {
    backgroundColor: "#0E0E14",
    borderWidth: 1,
    borderColor: "#222230",
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  historyPillActive: { backgroundColor: "rgba(255, 107, 0, 0.13)", borderColor: theme.colors.primary },
  historyPillTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  historyPillDate: { color: "#D4D4D8", fontSize: 12, fontWeight: "800" },
  historyPillDateActive: { color: theme.colors.primary },
  methodDot: { width: 7, height: 7, borderRadius: 3.5 },
  historyPillSub: { color: "#71717A", fontSize: 10, fontWeight: "700", marginTop: 3 },
  historyPillSubActive: { color: "#FFF" },

  emptyCard: {
    backgroundColor: "#0D0D13",
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.25)",
    marginBottom: 16,
  },
  emptyTitle: { color: "#FFF", fontSize: 14.5, fontWeight: "900", marginTop: 8 },
  emptySub: { color: "#8E8E93", fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 4 },

  recompBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(0, 230, 118, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(0, 230, 118, 0.38)",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  recompText: { color: "#00E676", fontSize: fontScale(11.5), fontWeight: "700", lineHeight: 16.5, flex: 1, minWidth: 0 },

  refBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0D0D14",
    borderRadius: 15,
    padding: 13,
    borderWidth: 1,
    borderColor: "#1F1F2E",
    marginBottom: 16,
  },
  refTextWrap: { flex: 1, minWidth: 0 },
  refTitle: { color: "#FFF", fontSize: fontScale(13.5), fontWeight: "900" },
  refSub: { color: "#8E8E93", fontSize: fontScale(11), fontWeight: "600", marginTop: 2 },
  btnLaudo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "rgba(255, 107, 0, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.45)",
    flexShrink: 0,
  },
  btnLaudoText: { color: theme.colors.primary, fontSize: fontScale(11), fontWeight: "900" },

  sectionTitle: { color: "#FFF", fontSize: fontScale(16), fontWeight: "900", marginBottom: 12, marginTop: 4 },
  gridRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  metricCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: "#0B0B11",
    borderRadius: 18,
    padding: scale(13),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.26)",
  },
  metricTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 4, marginBottom: 8 },
  metricTitleRow: { flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 },
  metricTitle: { color: "#8E8E93", fontSize: 9.5, fontWeight: "900", letterSpacing: 0.4, flexShrink: 1 },
  deltaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 0,
    maxWidth: "48%",
  },
  deltaText: { fontSize: 9.5, fontWeight: "900" },
  metricValRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 6, maxWidth: "100%" },
  metricVal: { fontSize: fontScale(22), fontWeight: "900", flexShrink: 1 },
  metricUnit: { color: "#71717A", fontSize: fontScale(12), fontWeight: "700", marginLeft: 4, flexShrink: 0 },
  metricSub: { color: "#71717A", fontSize: fontScale(10.5), lineHeight: 14 },

  tmbCard: {
    backgroundColor: "#140D06",
    borderRadius: 18,
    padding: scale(15),
    marginTop: 4,
    marginBottom: 18,
    borderWidth: 1.2,
    borderColor: "rgba(255, 107, 0, 0.38)",
    flexDirection: "row",
    alignItems: "center",
  },
  tmbCardEmpty: { backgroundColor: "#0C0C12", borderColor: "#1F1F2B" },
  tmbIconBg: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  tmbBody: { flex: 1, minWidth: 0 },
  tmbTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 },
  tmbKicker: { color: theme.colors.primary, fontSize: fontScale(10), fontWeight: "900", letterSpacing: 0.6, flex: 1, minWidth: 0 },
  tmbVal: { color: "#FFF", fontSize: fontScale(25), fontWeight: "900", flexShrink: 1 },
  tmbSub: { color: "#A1A1AA", fontSize: fontScale(10.5), marginTop: 2 },
  tmbEmpty: { color: "#71717A", fontSize: fontScale(11.5), lineHeight: 16.5, marginTop: 4 },

  extraCard: {
    backgroundColor: "#0B0B11",
    borderRadius: 20,
    padding: scale(16),
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.25)",
    marginBottom: 16,
  },
  extraHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  extraTitle: { color: "#FFF", fontSize: fontScale(15), fontWeight: "900", flex: 1, minWidth: 0 },
  chipsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  measurePill: {
    backgroundColor: "#12121B",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "#202030",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 4,
  },
  measureLbl: { color: "#8E8E93", fontSize: fontScale(11), fontWeight: "700", flex: 1, minWidth: 0 },
  measureVal: { color: "#FFF", fontSize: fontScale(12), fontWeight: "900", flexShrink: 0 },
});