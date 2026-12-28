import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "../../../../../components/ui/text";
import { ROTULO_GRUPO } from "../../../../../domain/training-engine/grupos-musculares";
import type { ResumoVitoria } from "../../../../../services/treino/finalizar-treino";
import { MuscleHeatmapCompacto } from "../../progress/strength-overview/components/muscle-heatmap-svg";
import { formatarDuracao, formatarKgInteiro, formatarKgPr, zonasDoResumo } from "../../workout-completion/use-vitoria";

export type FormatoCard = "stories" | "feed";
export type EstiloCard = "escuro" | "foto" | "mapa" | "minimal";
export type MetricaCard = "duracao" | "volume" | "series" | "recordes" | "grupos";

export const LARGURA_CARD = 360;
export const ALTURA_CARD: Record<FormatoCard, number> = { stories: 640, feed: 360 };

interface CardTreinoProps {
  resumo: ResumoVitoria;
  formato: FormatoCard;
  estilo: EstiloCard;
  metricas: MetricaCard[];
  fotoUri: string | null;
  cor: string;
  escala: number;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
}

const BRANCO = "#FFFFFF";
const CINZA = "rgba(255,255,255,0.72)";

function dataCurta(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

function Marca({ cor }: { cor: string }) {
  return (
    <View style={styles.marca}>
      <Ionicons name="barbell" size={12} color={cor} />
      <Text variant="caption" fixedScale style={styles.marcaTexto}>
        MatchTrainer
      </Text>
    </View>
  );
}

function Numeros({ resumo, metricas, cor, grande }: { resumo: ResumoVitoria; metricas: MetricaCard[]; cor: string; grande: boolean }) {
  const itens: { rotulo: string; valor: string }[] = [];
  if (metricas.includes("duracao")) itens.push({ rotulo: "Duração", valor: formatarDuracao(resumo.tempoTotalSeg) });
  if (metricas.includes("volume")) itens.push({ rotulo: "Volume", valor: `${formatarKgInteiro(resumo.volumeKg)} kg` });
  if (metricas.includes("series")) itens.push({ rotulo: "Séries", valor: String(resumo.seriesFeitas) });
  if (itens.length === 0) return null;
  return (
    <View style={styles.numeros}>
      {itens.map((item) => (
        <View key={item.rotulo} style={styles.numero}>
          <Text variant="metric" fixedScale tabular numberOfLines={1} adjustsFontSizeToFit style={[styles.numeroValor, grande && styles.numeroGrande]}>
            {item.valor}
          </Text>
          <Text variant="caption" fixedScale style={[styles.numeroRotulo, { color: cor }]}>
            {item.rotulo}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Recordes({ resumo, limite }: { resumo: ResumoVitoria; limite: number }) {
  if (resumo.recordes.length === 0) return null;
  return (
    <View style={styles.recordes}>
      {resumo.recordes.slice(0, limite).map((recorde) => (
        <View key={recorde.nome} style={styles.recorde}>
          <Ionicons name="trophy" size={13} color="#FFB020" />
          <Text variant="caption" fixedScale numberOfLines={1} style={styles.recordeNome}>
            {recorde.nome}
          </Text>
          <Text variant="caption" fixedScale tabular style={styles.recordeValor}>
            {formatarKgPr(recorde.antesKg)} → {formatarKgPr(recorde.depoisKg)} kg
          </Text>
        </View>
      ))}
    </View>
  );
}

function Grupos({ resumo }: { resumo: ResumoVitoria }) {
  if (resumo.grupos.length === 0) return null;
  return (
    <Text variant="caption" fixedScale numberOfLines={2} style={styles.grupos}>
      {resumo.grupos
        .slice(0, 4)
        .map((grupo) => ROTULO_GRUPO[grupo.grupo])
        .join(" • ")}
    </Text>
  );
}

export function CardTreino({ resumo, formato, estilo, metricas, fotoUri, cor, escala, ref }: CardTreinoProps) {
  const altura = ALTURA_CARD[formato];
  const stories = formato === "stories";
  const topo = stories ? Math.round(altura * 0.13) : 22;
  const base = stories ? Math.round(altura * 0.18) : 20;
  const mostrarRecordes = metricas.includes("recordes");
  const mostrarGrupos = metricas.includes("grupos");
  const deslocX = (LARGURA_CARD * escala - LARGURA_CARD) / 2;
  const deslocY = (altura * escala - altura) / 2;

  const cabecalho = (
    <View style={styles.cabecalho}>
      <Text variant="kicker" fixedScale style={[styles.kicker, { color: cor }]}>
        {resumo.recordes.length > 0 ? "Recorde pessoal" : "Treino concluído"} • {dataCurta(resumo.dataInicio)}
      </Text>
      <Text variant="h2" fixedScale numberOfLines={2} style={[styles.titulo, stories && styles.tituloGrande]}>
        {resumo.treinoNome}
      </Text>
    </View>
  );

  let conteudo: React.ReactNode;
  if (estilo === "minimal") {
    conteudo = (
      <View style={[styles.preencher, styles.centro, { paddingTop: topo, paddingBottom: base }]}>
        <Text variant="caption" fixedScale style={[styles.kicker, { color: CINZA }]}>
          {resumo.treinoNome}
        </Text>
        {metricas.includes("volume") ? (
          <Text variant="display" fixedScale tabular style={styles.minimalNumero}>
            {formatarKgInteiro(resumo.volumeKg)}
            <Text variant="title" fixedScale style={{ color: cor }}>
              {" "}
              kg
            </Text>
          </Text>
        ) : null}
        <View style={styles.minimalLinha}>
          {metricas.includes("duracao") ? (
            <Text variant="title" fixedScale tabular style={styles.minimalTexto}>
              {formatarDuracao(resumo.tempoTotalSeg)}
            </Text>
          ) : null}
          {metricas.includes("series") ? (
            <Text variant="title" fixedScale tabular style={styles.minimalTexto}>
              {resumo.seriesFeitas} séries
            </Text>
          ) : null}
        </View>
        {mostrarRecordes && resumo.recordes.length > 0 ? (
          <Text variant="caption" fixedScale style={{ color: "#FFB020" }}>
            {resumo.recordes.length} {resumo.recordes.length === 1 ? "recorde novo" : "recordes novos"}
          </Text>
        ) : null}
        <View style={styles.minimalMarca}>
          <Marca cor={cor} />
        </View>
      </View>
    );
  } else if (estilo === "mapa") {
    conteudo = (
      <View style={[styles.preencher, styles.coluna, { paddingTop: topo, paddingBottom: base }]}>
        {cabecalho}
        <View style={[styles.mapa, !stories && styles.mapaFeed]}>
          <MuscleHeatmapCompacto
            zonas={zonasDoResumo(resumo)}
            cor={cor}
            largura={stories ? 104 : 62}
            corInativa="#1B1B26"
            corBorda="#2E2E40"
            corRotulo={CINZA}
            mostrarRotulos={stories}
            fixedScale
          />
          {!stories && mostrarGrupos ? (
            <View style={styles.flex}>
              <Grupos resumo={resumo} />
            </View>
          ) : null}
        </View>
        {stories && mostrarGrupos ? <Grupos resumo={resumo} /> : null}
        <Numeros resumo={resumo} metricas={metricas} cor={cor} grande={false} />
        <Marca cor={cor} />
      </View>
    );
  } else {
    conteudo = (
      <View style={[styles.preencher, styles.coluna, { paddingTop: topo, paddingBottom: base }]}>
        {cabecalho}
        <View style={styles.espaco} />
        {mostrarGrupos ? <Grupos resumo={resumo} /> : null}
        <Numeros resumo={resumo} metricas={metricas} cor={cor} grande={stories} />
        {mostrarRecordes ? <Recordes resumo={resumo} limite={stories ? 3 : 1} /> : null}
        <Marca cor={cor} />
      </View>
    );
  }

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[
        styles.card,
        {
          height: altura,
          transform: [{ translateX: deslocX }, { translateY: deslocY }, { scale: escala }],
        },
      ]}
    >
      {estilo === "foto" && fotoUri ? (
        <>
          <Image source={{ uri: fotoUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient
            colors={["rgba(0,0,0,0.55)", "rgba(0,0,0,0.05)", "rgba(0,0,0,0.25)", "rgba(0,0,0,0.88)"]}
            locations={[0, 0.3, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : estilo === "minimal" ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "#000000" }]} />
      ) : (
        <LinearGradient
          colors={["#0B0B11", "#12121B", `${cor}33`]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={[styles.preencher, styles.margens]}>{conteudo}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: LARGURA_CARD,
    overflow: "hidden",
    backgroundColor: "#0B0B11",
  },
  preencher: {
    flex: 1,
  },
  margens: {
    paddingHorizontal: 24,
  },
  coluna: {
    gap: 12,
  },
  centro: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  espaco: {
    flex: 1,
  },
  cabecalho: {
    gap: 4,
  },
  kicker: {
    letterSpacing: 1.2,
  },
  titulo: {
    color: BRANCO,
  },
  tituloGrande: {
    fontSize: 30,
    lineHeight: 34,
  },
  numeros: {
    flexDirection: "row",
    gap: 12,
  },
  numero: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  numeroValor: {
    color: BRANCO,
    fontSize: 24,
    lineHeight: 28,
  },
  numeroGrande: {
    fontSize: 28,
    lineHeight: 32,
  },
  numeroRotulo: {
    letterSpacing: 0.4,
  },
  recordes: {
    gap: 6,
  },
  recorde: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "rgba(255,176,32,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,176,32,0.4)",
  },
  recordeNome: {
    flex: 1,
    minWidth: 0,
    color: BRANCO,
  },
  recordeValor: {
    color: "#FFD166",
  },
  grupos: {
    color: CINZA,
  },
  marca: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    opacity: 0.85,
  },
  marcaTexto: {
    color: CINZA,
    letterSpacing: 0.6,
  },
  mapa: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mapaFeed: {
    flexDirection: "row",
    gap: 16,
  },
  minimalNumero: {
    color: BRANCO,
    fontSize: 64,
    lineHeight: 70,
  },
  minimalLinha: {
    flexDirection: "row",
    gap: 18,
  },
  minimalTexto: {
    color: CINZA,
  },
  minimalMarca: {
    position: "absolute",
    bottom: 0,
    alignSelf: "center",
  },
});
