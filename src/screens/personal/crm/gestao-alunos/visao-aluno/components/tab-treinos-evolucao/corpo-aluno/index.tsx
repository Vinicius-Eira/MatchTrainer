import React from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { Text } from "../../../../../../../../components/ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { CorpoAnatomicoSvg } from "../../../../../../../../components/physical-assessment/anatomical-body-svg";
import { EvolucaoCorporalChart } from "../../../../../../../../components/physical-assessment/body-progress-chart";
import {
  formatarDataBR,
  formatarDataCurtaBR,
  formatarNumeroBR,
  parseNumeroBr,
} from "../../../../../../../../domain/avaliacao-fisica/calculations";
import { DeltaIndicador } from "../../../../../../../../domain/avaliacao-fisica/types";
import { theme } from "../../../../../../../../theme/theme";
import { styles } from "./styles";
import { getTagAvaliacao, useCorpoAluno } from "./use-corpo-aluno";

const CardIndicador = ({
  titulo,
  valor,
  unidade,
  delta,
  icone,
  subtitulo,
  destaqueCor = "#FFF",
  tagOrigem,
  reservarDelta = false,
}: {
  titulo: string;
  valor: string;
  unidade: string;
  delta?: DeltaIndicador;
  icone: any;
  subtitulo: string;
  destaqueCor?: string;
  tagOrigem?: string | null;
  reservarDelta?: boolean;
}) => {
  const temDelta = Boolean(delta?.disponivel && delta.texto);
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricTop}>
        <View style={styles.metricTitleRow}>
          <Ionicons name={icone} size={14} color={theme.colors.primary} style={{ marginRight: 5 }} />
          <Text style={styles.metricTitle} numberOfLines={1}>
            {titulo}
          </Text>
        </View>
      </View>

      {temDelta || reservarDelta ? (
        <View style={styles.deltaSlot}>
          {temDelta && delta ? (
            <View style={[styles.deltaBadge, { backgroundColor: `${delta.cor}1A`, borderColor: `${delta.cor}55` }]}>
              <Text style={[styles.deltaText, { color: delta.cor }]}>{delta.texto}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.metricValRow}>
        <Text style={[styles.metricVal, { color: destaqueCor }]}>{valor}</Text>
        {unidade ? <Text style={styles.metricUnit}>{unidade}</Text> : null}
      </View>

      <View style={styles.metricFooter}>
        <Text style={styles.metricSub} numberOfLines={2}>
          {subtitulo}
        </Text>
        {tagOrigem ? <Text style={styles.metricOrigem}>{tagOrigem}</Text> : null}
      </View>
    </View>
  );
};

export function CorpoAluno(props: any) {
  const {
    loadingBio,
    avaliacoesBio,
    indiceBioSelecionada,
    setIndiceBioSelecionada,
    bioAtual,
    bioAnterior,
    comparacaoAtual,
    metadataAtual,
    segmentarAtual,
    segmentarAnterior,
    mmeAtual,
    massaMagraAtual,
    massaGordaAtual,
    imcAtual,
    rcqAtual,
    metaPesoNum,
    tipoSegmentar,
    setTipoSegmentar,
    onAbrirLaudoOriginal,
  } = props;

  const v = useCorpoAluno(props);
  const reservarDelta = Boolean(bioAnterior);

  return (
    <View>
      {loadingBio ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Carregando avaliações físicas...</Text>
        </View>
      ) : avaliacoesBio.length > 0 ? (
        <View style={styles.historyContainer}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyLabel}>HISTÓRICO ({avaliacoesBio.length})</Text>
            <Text style={styles.compareHint}>
              {bioAnterior
                ? `Comparando com ${formatarDataCurtaBR(bioAnterior.data_registro)}`
                : "Primeira avaliação"}
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.historyScroll}>
            {avaliacoesBio.map((item: any, idx: number) => {
              const selecionada = idx === indiceBioSelecionada;
              const tag = getTagAvaliacao(item);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.historyPill, selecionada && styles.historyPillActive]}
                  onPress={() => setIndiceBioSelecionada(idx)}
                  activeOpacity={0.78}
                >
                  <View style={styles.historyPillTop}>
                    <Text style={[styles.historyPillDate, selecionada && styles.historyPillDateActive]}>
                      {formatarDataCurtaBR(item.data_registro)}
                    </Text>
                    <View style={[styles.methodDot, { backgroundColor: tag.cor }]} />
                  </View>
                  <Text style={[styles.historyPillSub, selecionada && styles.historyPillSubActive]}>
                    {formatarNumeroBR(item.peso)} kg • {tag.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View style={styles.emptyBanner}>
          <Ionicons name="analytics-outline" size={22} color={theme.colors.primary} style={{ marginRight: 10 }} />
          <Text style={styles.emptyBannerText}>
            Nenhuma avaliação registrada ainda. Toque em Nova Avaliação Física acima para cadastrar Bioimpedância,
            Adipometria ou importar CSV.
          </Text>
        </View>
      )}

      {comparacaoAtual?.recomposicaoDetectada ? (
        <View style={styles.recompBanner}>
          <Ionicons name="trending-up" size={16} color="#00E676" />
          <Text style={styles.recompText}>
            Recomposição Corporal detectada: queda de gordura com ganho de massa muscular/magra mesmo com peso estável.
          </Text>
        </View>
      ) : null}

      {comparacaoAtual?.comparacaoMetodosDiferentes ? (
        <View style={styles.methodWarnBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#FFD700" />
          <Text style={styles.methodWarnText}>
            Você está comparando métodos diferentes ({String(bioAtual?.tipo_avaliacao || "bio").toUpperCase()} vs{" "}
            {String(bioAnterior?.tipo_avaliacao || "bio").toUpperCase()}). Considere a margem natural entre protocolos.
          </Text>
        </View>
      ) : null}

      {bioAtual ? (
        <View style={styles.selectedMetaBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.selectedMetaTitle}>Avaliação de {formatarDataBR(bioAtual.data_registro)}</Text>
            <Text style={styles.selectedMetaSub}>{v.subtituloAvaliacao}</Text>
          </View>
          {bioAtual.arquivo_bioimpedancia_url ? (
            <TouchableOpacity
              style={styles.btnLaudo}
              onPress={() => onAbrirLaudoOriginal(bioAtual.arquivo_bioimpedancia_url)}
              activeOpacity={0.8}
            >
              <Ionicons name="document-text-outline" size={14} color={theme.colors.primary} />
              <Text style={styles.btnLaudoText}>Laudo</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Composição Corporal</Text>

      <View style={styles.gridRow}>
        <CardIndicador
          icone="scale-outline"
          titulo="PESO CORPORAL"
          valor={formatarNumeroBR(bioAtual?.peso)}
          unidade="kg"
          delta={comparacaoAtual?.peso}
          reservarDelta={reservarDelta}
          subtitulo={
            imcAtual?.valor
              ? `IMC ${formatarNumeroBR(imcAtual.valor)} (${imcAtual.classificacao})`
              : "Peso na data da avaliação"
          }
        />
        <CardIndicador
          icone="pie-chart"
          titulo="GORDURA CORP."
          valor={formatarNumeroBR(bioAtual?.percentual_gordura)}
          unidade="%"
          delta={comparacaoAtual?.gorduraPct}
          reservarDelta={reservarDelta}
          destaqueCor={theme.colors.primary}
          subtitulo={
            massaGordaAtual?.valor !== null
              ? `Massa gorda: ${formatarNumeroBR(massaGordaAtual.valor)} kg`
              : "Proporção de tecido adiposo"
          }
          tagOrigem={massaGordaAtual?.origem === "calculado" ? "derivado" : null}
        />
      </View>

      <View style={styles.gridRow}>
        <CardIndicador
          icone="fitness"
          titulo="M. MUSCULAR"
          valor={formatarNumeroBR(mmeAtual?.valor)}
          unidade="kg"
          delta={comparacaoAtual?.massaMuscular}
          reservarDelta={reservarDelta}
          destaqueCor="#00E676"
          subtitulo={mmeAtual?.valor !== null ? "Músculos esqueléticos (MME)" : "Disponível em Bioimpedância"}
        />
        <CardIndicador
          icone="body-outline"
          titulo="MASSA MAGRA"
          valor={formatarNumeroBR(massaMagraAtual?.valor)}
          unidade="kg"
          delta={comparacaoAtual?.massaMagra}
          reservarDelta={reservarDelta}
          destaqueCor="#38BDF8"
          subtitulo="Massa livre de gordura (MLG)"
          tagOrigem={massaMagraAtual?.origem === "calculado" ? "calculado" : null}
        />
      </View>

      <View style={styles.gridRow}>
        <CardIndicador
          icone="water"
          titulo="ÁGUA CORPORAL"
          valor={formatarNumeroBR(bioAtual?.agua_corporal)}
          unidade="L"
          delta={comparacaoAtual?.aguaCorporal}
          reservarDelta={reservarDelta}
          subtitulo={
            parseNumeroBr(bioAtual?.agua_corporal) !== null
              ? "Hidratação e volume intracelular"
              : "Não medida nesta avaliação"
          }
        />
        <CardIndicador
          icone="warning"
          titulo="GORD. VISCERAL"
          valor={formatarNumeroBR(bioAtual?.gordura_visceral, 0)}
          unidade="lvl"
          delta={comparacaoAtual?.gorduraVisceral}
          reservarDelta={reservarDelta}
          subtitulo={
            parseNumeroBr(bioAtual?.gordura_visceral) !== null
              ? "Gordura interna entre órgãos"
              : "Não medida nesta avaliação"
          }
        />
      </View>

      <View style={[styles.tmbCard, !v.temTmb && styles.tmbCardEmpty]}>
        <View style={styles.tmbIconBg}>
          <Ionicons name="flame" size={26} color={v.temTmb ? theme.colors.primary : "#52525B"} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.tmbTopRow}>
            <Text style={[styles.tmbKicker, !v.temTmb && { color: "#71717A" }]}>TAXA METABÓLICA BASAL</Text>
          </View>
          {v.temTmb && comparacaoAtual?.tmb?.disponivel && comparacaoAtual.tmb.texto ? (
            <View style={[styles.deltaSlot, styles.tmbDeltaSlot]}>
              <View
                style={[
                  styles.deltaBadge,
                  {
                    backgroundColor: `${comparacaoAtual.tmb.cor}1A`,
                    borderColor: `${comparacaoAtual.tmb.cor}55`,
                  },
                ]}
              >
                <Text style={[styles.deltaText, { color: comparacaoAtual.tmb.cor }]}>{comparacaoAtual.tmb.texto}</Text>
              </View>
            </View>
          ) : null}

          {v.temTmb ? (
            <>
              <View style={styles.metricValRow}>
                <Text style={styles.tmbValue}>{formatarNumeroBR(bioAtual?.taxa_metabolica_basal, 0)}</Text>
                <Text style={styles.metricUnit}>kcal/dia</Text>
              </View>
              <Text style={styles.tmbSub}>
                Medição real de {formatarDataBR(bioAtual?.data_registro)}
                {comparacaoAtual?.dataAnteriorTmb
                  ? ` • Comparado a ${formatarDataCurtaBR(comparacaoAtual.dataAnteriorTmb)}`
                  : ""}
              </Text>
            </>
          ) : (
            <Text style={styles.tmbEmptyText}>
              Não informada nesta avaliação. O MatchTrainer exibe a TMB apenas quando medida em exame real.
            </Text>
          )}
        </View>
      </View>

      {avaliacoesBio.length > 0 ? (
        <EvolucaoCorporalChart avaliacoes={avaliacoesBio} metaPeso={metaPesoNum} larguraDesconto={104} />
      ) : null}

      <Text style={styles.sectionTitle}>Análise Segmentar</Text>
      <CorpoAnatomicoSvg
        segmentarAtual={segmentarAtual}
        segmentarAnterior={segmentarAnterior}
        tipoSegmentar={tipoSegmentar}
        onChangeTipo={setTipoSegmentar}
        modo="personal"
      />

      {v.temDobras ? (
        <View style={styles.extraCard}>
          <View style={styles.extraHeader}>
            <MaterialCommunityIcons name="ruler" size={18} color={theme.colors.primary} />
            <Text style={styles.extraTitle}>Adipometria (Dobras Cutâneas)</Text>
          </View>

          {metadataAtual?.soma_dobras_mm ? (
            <View style={styles.extraBannerRow}>
              <Text style={styles.extraBannerLbl}>
                Soma: {formatarNumeroBR(metadataAtual.soma_dobras_mm)} mm
                {metadataAtual?.densidade_corporal ? ` • Dc: ${metadataAtual.densidade_corporal}` : ""}
              </Text>
              {metadataAtual?.peso_proposto_kg ? (
                <Text style={styles.extraBannerVal}>Alvo: {formatarNumeroBR(metadataAtual.peso_proposto_kg)} kg</Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.chipsGrid}>
            {v.listaDobras.map((d) => (
              <View key={d.key} style={styles.measurePill}>
                <Text style={styles.measureLbl}>{d.lbl}</Text>
                <Text style={styles.measureVal}>{formatarNumeroBR(d.val)} mm</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {v.temPerimetria ? (
        <View style={styles.extraCard}>
          <View style={styles.extraHeader}>
            <MaterialCommunityIcons name="tape-measure" size={18} color={theme.colors.primary} />
            <Text style={styles.extraTitle}>Perimetria (Circunferências)</Text>
          </View>

          {rcqAtual?.valor !== null || v.simetriaBracosPerim.disponivel || v.simetriaCoxasPerim.disponivel ? (
            <View style={styles.perimIndicesRow}>
              {rcqAtual?.valor !== null ? (
                <View style={styles.perimIndexPill}>
                  <Text style={styles.perimIndexLbl}>RCQ ({rcqAtual.classificacao})</Text>
                  <Text style={[styles.perimIndexVal, { color: rcqAtual.cor }]}>
                    {formatarNumeroBR(rcqAtual.valor, 2)}
                  </Text>
                </View>
              ) : null}
              {v.simetriaBracosPerim.disponivel ? (
                <View style={styles.perimIndexPill}>
                  <Text style={styles.perimIndexLbl}>BRAÇOS</Text>
                  <Text style={[styles.perimIndexVal, { color: v.simetriaBracosPerim.cor }]}>
                    {v.simetriaBracosPerim.label}
                  </Text>
                </View>
              ) : null}
              {v.simetriaCoxasPerim.disponivel ? (
                <View style={styles.perimIndexPill}>
                  <Text style={styles.perimIndexLbl}>COXAS</Text>
                  <Text style={[styles.perimIndexVal, { color: v.simetriaCoxasPerim.cor }]}>
                    {v.simetriaCoxasPerim.label}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.chipsGrid}>
            {v.listaPerimetria.map((m) => (
              <View key={m.lbl} style={styles.measurePill}>
                <Text style={styles.measureLbl}>{m.lbl}</Text>
                <Text style={styles.measureVal}>{formatarNumeroBR(m.val)} cm</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {bioAtual?.observacoes ? (
        <View style={styles.obsBox}>
          <Text style={styles.obsLabel}>OBSERVAÇÕES DA AVALIAÇÃO</Text>
          <Text style={styles.obsText}>{bioAtual.observacoes}</Text>
        </View>
      ) : null}
    </View>
  );
}