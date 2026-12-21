import React, { useState } from "react";
import { Image, ScrollView, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Text } from "../../../../../components/ui/text";
import { CategoriaPublicacao, hexToRgba, PublicacaoVitrine } from "../use-personal-public-profile";
import { ResultViewerModal } from "./result-viewer-modal";
import { styles } from "./styles";

interface ResultsProps {
  publicacoes: PublicacaoVitrine[];
  isOwner: boolean;
  accent?: string;
  onPublicarNovo?: () => void;
  onSelectPublicacao?: (pub: PublicacaoVitrine) => void;
}

const FILTROS: { id: CategoriaPublicacao; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "resultado", label: "Transformações" },
  { id: "treino", label: "Treinos" },
  { id: "certificado", label: "Certificados" },
  { id: "espaco", label: "Espaço" },
];

export function resolverTagCaso(pub: PublicacaoVitrine): { label: string; icon: any } {
  const texto = `${pub.titulo || ""} ${pub.legenda || ""} ${pub.metrica_destaque || ""}`.toLowerCase();
  if (texto.includes("hipertrof") || texto.includes("massa") || texto.includes("ganho")) {
    return { label: "Hipertrofia", icon: "barbell-outline" };
  }
  if (texto.includes("defini") || texto.includes("seca") || texto.includes("cutting")) {
    return { label: "Definição", icon: "flame-outline" };
  }
  if (texto.includes("emagrec") || texto.includes("peso") || texto.includes("gordura")) {
    return { label: "Emagrecimento", icon: "trending-down-outline" };
  }
  if (texto.includes("reabilit") || texto.includes("lesão") || texto.includes("lesao") || texto.includes("dor")) {
    return { label: "Reabilitação", icon: "shield-checkmark-outline" };
  }
  if (texto.includes("perform") || texto.includes("força") || texto.includes("forca")) {
    return { label: "Performance", icon: "speedometer-outline" };
  }
  if (pub.categoria === "treino") return { label: "Treino", icon: "barbell-outline" };
  if (pub.categoria === "certificado") return { label: "Certificação", icon: "ribbon-outline" };
  if (pub.categoria === "espaco") return { label: "Espaço", icon: "location-outline" };
  return { label: "Transformação", icon: "trophy-outline" };
}

function CaseCard({
  pub,
  destaque,
  accent,
  onPress,
}: {
  pub: PublicacaoVitrine;
  destaque: boolean;
  accent: string;
  onPress: () => void;
}) {
  const tag = resolverTagCaso(pub);
  const titulo = pub.titulo?.trim() || "Caso de Evolução";
  const legenda = pub.legenda?.trim() || "Registro verificado na vitrine do treinador.";

  return (
    <TouchableOpacity
      style={[styles.caseCard, destaque ? styles.caseCardFeatured : styles.caseCardCompact]}
      onPress={onPress}
      activeOpacity={0.86}
    >
      <View style={[styles.caseImageWrap, destaque ? styles.caseImageFeatured : styles.caseImageCompact]}>
        <Image source={{ uri: pub.imagem_url }} style={styles.caseImage} resizeMode="cover" />
        <LinearGradient colors={["rgba(4,4,6,0.58)", "transparent"]} style={styles.caseTopFade} />
        <LinearGradient colors={["transparent", "rgba(10,10,14,0.88)"]} style={styles.caseBottomFade} />

        <View style={styles.caseTopOverlay}>
          <View style={styles.objectivePill}>
            <Ionicons name={tag.icon} size={11} color={accent} />
            <Text style={styles.objectivePillText} numberOfLines={1}>
              {tag.label}
            </Text>
          </View>

          {pub.fixado ? (
            <View style={[styles.pinBadge, { borderColor: hexToRgba(accent, 0.55) }]}>
              <Ionicons name="pin" size={11} color={accent} />
            </View>
          ) : null}
        </View>

        {pub.metrica_destaque ? (
          <View style={styles.caseBottomOverlay}>
            <View style={styles.evolutionPill}>
              <Ionicons name="trending-up" size={12} color="#22C55E" />
              <Text style={styles.evolutionPillText} numberOfLines={1}>
                {pub.metrica_destaque}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.caseBody}>
        <Text style={destaque ? styles.caseTitleFeatured : styles.caseTitleCompact} numberOfLines={destaque ? 2 : 1}>
          {titulo}
        </Text>
        <Text style={styles.caseCaption} numberOfLines={destaque ? 2 : 2}>
          {legenda}
        </Text>
        <View style={styles.caseFooterRow}>
          <Text style={[styles.caseActionText, { color: accent }]}>Ver detalhes</Text>
          <Ionicons name="expand-outline" size={13} color={accent} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function Results({
  publicacoes,
  isOwner,
  accent = "#FF6B00",
  onPublicarNovo,
  onSelectPublicacao,
}: ResultsProps) {
  const [filtro, setFiltro] = useState<CategoriaPublicacao>("todos");
  const [pubSelecionada, setPubSelecionada] = useState<PublicacaoVitrine | null>(null);

  const accentSoft = hexToRgba(accent, 0.14);
  const accentBorder = hexToRgba(accent, 0.48);

  const handleAbrirPublicacao = (pub: PublicacaoVitrine) => {
    if (onSelectPublicacao) {
      onSelectPublicacao(pub);
      return;
    }
    setPubSelecionada(pub);
  };

  const listaFiltrada =
    filtro === "todos" ? publicacoes : publicacoes.filter((item) => item.categoria === filtro);

  const poucosRegistros = listaFiltrada.length <= 2;
  const principal = !poucosRegistros ? listaFiltrada[0] : null;
  const secundarios = !poucosRegistros ? listaFiltrada.slice(1) : [];

  return (
    <View style={styles.wrapper}>
      {publicacoes.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtrosScroll}>
          {FILTROS.map((f) => {
            const ativo = filtro === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filtroChip, ativo && { backgroundColor: accentSoft, borderColor: accentBorder }]}
                onPress={() => setFiltro(f.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filtroChipText, ativo && [styles.filtroChipTextAtivo, { color: accent }]]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {listaFiltrada.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={[styles.emptyIconRing, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
            <Ionicons name="sparkles-outline" size={26} color={accent} />
          </View>
          <Text style={styles.emptyTitle}>
            {publicacoes.length === 0 ? "Vitrine de Transformações" : "Nenhum caso nesta categoria"}
          </Text>
          <Text style={styles.emptyDesc}>
            {isOwner
              ? "Publique fotos de evoluções, treinos ou certificações para aumentar a confiança no seu perfil."
              : "Este treinador ainda não publicou registros nesta categoria."}
          </Text>
          {isOwner && onPublicarNovo ? (
            <TouchableOpacity
              style={[styles.btnPublicarEmpty, { backgroundColor: accentSoft, borderColor: accent }]}
              onPress={onPublicarNovo}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={16} color={accent} />
              <Text style={[styles.btnPublicarEmptyText, { color: accent }]}>Adicionar foto / resultado</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : poucosRegistros ? (
        <View style={styles.casesList}>
          {listaFiltrada.map((pub) => (
            <CaseCard
              key={pub.id}
              pub={pub}
              destaque={true}
              accent={accent}
              onPress={() => handleAbrirPublicacao(pub)}
            />
          ))}
        </View>
      ) : (
        <View style={styles.casesList}>
          {principal ? (
            <CaseCard
              pub={principal}
              destaque={true}
              accent={accent}
              onPress={() => handleAbrirPublicacao(principal)}
            />
          ) : null}
          <View style={styles.casesGrid}>
            {secundarios.map((pub) => (
              <CaseCard
                key={pub.id}
                pub={pub}
                destaque={false}
                accent={accent}
                onPress={() => handleAbrirPublicacao(pub)}
              />
            ))}
          </View>
        </View>
      )}

      {!onSelectPublicacao ? (
        <ResultViewerModal publicacao={pubSelecionada} accent={accent} onClose={() => setPubSelecionada(null)} />
      ) : null}
    </View>
  );
}
