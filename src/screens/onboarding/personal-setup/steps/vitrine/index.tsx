import React, { useCallback, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../../../../../components/ui/text";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { FeedbackModal } from "../../../../../components/ui/feedback-modal";
import { ProBadge } from "../../../../../components/ui/pro-badge";
import { UpgradeModal, type UpgradeTier } from "../../../../../components/ui/upgrade-modal";
import { useEntitlements } from "../../../../../contexts/entitlements-context";
import { usePlanAccent } from "../../../../../theme/plan-accent";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { CATEGORIAS_PUBLICACAO, hexToRgba, PALETAS_VITRINE } from "../../constants";
import { styles } from "../../styles";
import { FormacaoSetupItem, PublicacaoSetupItem } from "../../use-personal-setup";
import { vStyles } from "./styles";
import { VitrineLivePreviewModal } from "./modal";

type SubAbaVitrine = "visual" | "formacao" | "resultados";

const SUGESTOES_DIFERENCIAIS = [
  "Correção de execução por vídeo",
  "Ajustes semanais de carga",
  "Suporte direto no WhatsApp",
  "Treino adaptado à sua rotina",
  "Avaliação física e metas claras",
];

const LABEL_CAT_CURTA: Record<string, string> = {
  resultado: "Result",
  treino: "Treino",
  certificado: "Certif",
  espaco: "Espaço",
};

export function Vitrine({ state, actions }: { state: any; actions: any }) {
  const { hasFeature } = useEntitlements();
  const planAccent = usePlanAccent();
  const hasPersonalizacao = hasFeature("vitrine_personalizacao");
  const hasFotosExtras = hasFeature("vitrine_fotos_extras");
  const hasVideoPitch = hasFeature("video_pitch_vitrine");
  const [upgradeModal, setUpgradeModal] = useState<{
    visible: boolean;
    tier: UpgradeTier;
    title: string;
    description: string;
    origin: string;
  }>({ visible: false, tier: "pro", title: "", description: "", origin: "vitrine_setup" });

  const openUpgrade = (tier: UpgradeTier, title: string, description: string, origin: string) => {
    setUpgradeModal({ visible: true, tier, title, description, origin });
  };

  const [fotoParaExcluir, setFotoParaExcluir] = useState<string | null>(null);
  const [subAba, setSubAba] = useState<SubAbaVitrine>("visual");
  const [previewFullAberto, setPreviewFullAberto] = useState(false);
  const [campoFocado, setCampoFocado] = useState<string | null>(null);

  const [novoDif, setNovoDif] = useState("");

  const [formTitulo, setFormTitulo] = useState("");
  const [formInst, setFormInst] = useState("");
  const [formAno, setFormAno] = useState("");

  const [modalPostAberto, setModalPostAberto] = useState(false);
  const [editandoPost, setEditandoPost] = useState<PublicacaoSetupItem | null>(null);
  const [postUri, setPostUri] = useState<string | null>(null);
  const [postBase64, setPostBase64] = useState<string | null>(null);
  const [postCat, setPostCat] = useState<"resultado" | "treino" | "certificado" | "espaco">("resultado");
  const [postMetrica, setPostMetrica] = useState("");
  const [postTitulo, setPostTitulo] = useState("");
  const [postLegenda, setPostLegenda] = useState("");
  const [postFixado, setPostFixado] = useState(false);

  const accent: string = state.corDestaque || "#FF6B00";
  const accentSoft = hexToRgba(accent, 0.14);
  const accentBorder = hexToRgba(accent, 0.45);
  const paletaAtiva = PALETAS_VITRINE.find((p) => p.hex.toLowerCase() === accent.toLowerCase()) || PALETAS_VITRINE[0];

  const pontosVitrine =
    (state.capaUrl ? 25 : 0) +
    (state.headline?.trim().length >= 10 ? 15 : 0) +
    (state.bio?.trim().length >= 30 ? 20 : 0) +
    (state.metodoDescricao?.trim().length >= 15 || state.diferenciaisLista.length > 0 ? 20 : 0) +
    (state.publicacoes.length > 0 ? 20 : 0);

  const corForca = pontosVitrine >= 80 ? "#00E676" : accent;
  const isCrefVerificado = Boolean(state.crefVerificacao?.crefVerificado || state.crefVerificacao?.status === "aprovado");
  const fotosExtrasBloqueado = state.publicacoes.length >= 1 && !hasFotosExtras;

  const subAbas: { id: SubAbaVitrine; label: string; icon: string }[] = [
    { id: "visual", label: "Bio", icon: "sparkles-outline" },
    { id: "formacao", label: state.formacoes.length > 0 ? `Autoridade (${state.formacoes.length})` : "Autoridade", icon: "ribbon-outline" },
    { id: "resultados", label: state.publicacoes.length > 0 ? `Fotos (${state.publicacoes.length})` : "Fotos", icon: "grid-outline" },
  ];

  const getFocusStyle = (campo: string) =>
    campoFocado === campo ? { borderColor: accent, backgroundColor: hexToRgba(accent, 0.06) } : undefined;

  const handleAddDiferencial = (textoSugestao?: string) => {
    const val = (textoSugestao ?? novoDif).trim();
    if (!val) {
      actions.mostrarFeedback("warning", "Escreva um diferencial", "Digite um diferencial no campo ou toque em uma sugestão rápida acima.");
      return;
    }
    if (state.diferenciaisLista.some((d: string) => d.toLowerCase() === val.toLowerCase())) {
      if (textoSugestao) {
        const idx = state.diferenciaisLista.findIndex((d: string) => d.toLowerCase() === val.toLowerCase());
        if (idx >= 0) actions.removerDiferencial(idx);
      } else {
        actions.mostrarFeedback("info", "Já adicionado", "Esse diferencial já está na sua lista.");
      }
      return;
    }
    actions.adicionarDiferencial(val);
    if (!textoSugestao) setNovoDif("");
  };

  const handleAddFormacao = () => {
    if (!formTitulo.trim() || !formInst.trim()) {
      actions.mostrarFeedback("warning", "Campos obrigatórios", "Informe o curso/graduação e a instituição.");
      return;
    }
    actions.adicionarFormacao({
      titulo: formTitulo.trim(),
      instituicao: formInst.trim(),
      ano: formAno.trim() || undefined,
    });
    setFormTitulo("");
    setFormInst("");
    setFormAno("");
  };

  const abrirModalNovoPost = () => {
    if (fotosExtrasBloqueado) {
      openUpgrade(
        "pro",
        "Fotos Extras na Vitrine",
        "No plano Grátis você pode exibir 1 foto na vitrine. Assine o Personal Pro (R$ 39,90/mês) para publicar resultados, treinos e espaço sem limitações.",
        "vitrine_fotos_extras"
      );
      return;
    }
    setEditandoPost(null);
    setPostUri(null);
    setPostBase64(null);
    setPostCat("resultado");
    setPostMetrica("");
    setPostTitulo("");
    setPostLegenda("");
    setPostFixado(false);
    setModalPostAberto(true);
  };

  const abrirModalEditarPost = (pub: PublicacaoSetupItem) => {
    setEditandoPost(pub);
    setPostUri(pub.imagem_url);
    setPostBase64(null);
    setPostCat(pub.categoria);
    setPostMetrica(pub.metrica_destaque || "");
    setPostTitulo(pub.titulo || "");
    setPostLegenda(pub.legenda || "");
    setPostFixado(Boolean(pub.fixado));
    setModalPostAberto(true);
  };

  const escolherFotoPost = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      actions.mostrarFeedback("warning", "Permissão necessária", "Libere o acesso à galeria para adicionar fotos de resultados.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.7,
    });
    if (!res.canceled && res.assets && res.assets[0]) {
      setPostUri(res.assets[0].uri);
      setPostBase64("pending");
    }
  };

  const confirmarPost = () => {
    if (editandoPost && actions.atualizarPublicacaoLocal) {
      actions.atualizarPublicacaoLocal({
        ...editandoPost,
        categoria: postCat,
        metrica_destaque: postMetrica.trim() || null,
        titulo: postTitulo.trim() || null,
        legenda: postLegenda.trim() || null,
        fixado: postFixado,
      });
      setModalPostAberto(false);
      return;
    }
    if (!postUri || !postBase64) {
      actions.mostrarFeedback("warning", "Escolha uma foto", "Selecione uma imagem da galeria para adicionar à sua vitrine.");
      return;
    }
    actions.adicionarPublicacaoLocal({
      imagem_url: postUri,
      categoria: postCat,
      metrica_destaque: postMetrica.trim() || null,
      titulo: postTitulo.trim() || null,
      legenda: postLegenda.trim() || null,
      fixado: postFixado,
    });
    setModalPostAberto(false);
  };

  const confirmarExcluirFoto = (id: string) => {
    setFotoParaExcluir(id);
  };

  const handleConfirmarExclusao = useCallback(() => {
    if (fotoParaExcluir) {
      actions.removerPublicacao(fotoParaExcluir);
      setFotoParaExcluir(null);
    }
  }, [fotoParaExcluir, actions]);

  return (
    <View style={styles.stepContainer}>
      <View style={styles.headerTextContainer}>
        <Text style={styles.mainTitle}>
          Sua <Text style={[styles.titleHighlight, { color: accent }]}>Vitrine.</Text>
        </Text>
        <Text style={styles.subTitle}>
          Personalize sua cor, fotos e autoridade, e veja ao vivo como o aluno vai te enxergar.
        </Text>
      </View>


      <View style={[vStyles.previewCard, { borderColor: accentBorder }]}>
        <View style={vStyles.previewCoverBox}>
          {state.capaUrl ? (
            <Image source={{ uri: state.capaUrl }} style={vStyles.previewCoverImg} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={[hexToRgba(accent, 0.36), "#14141C", "#09090D"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={vStyles.previewCoverImg}
            />
          )}
          <LinearGradient colors={["transparent", "#09090D"]} style={vStyles.previewCoverFade} />

          <View style={vStyles.previewTopActions}>
            <View style={vStyles.previewBadgeLive}>
              <View style={vStyles.previewDotLive} />
              <Text style={vStyles.previewBadgeLiveText}>MINI-INSTAGRAM</Text>
            </View>
            <TouchableOpacity
              style={[
                vStyles.previewCoverBtn,
                {
                  borderColor: hasPersonalizacao ? accent : "rgba(255, 107, 0, 0.55)",
                  backgroundColor: hasPersonalizacao ? "rgba(9, 9, 13, 0.85)" : "rgba(20, 14, 10, 0.92)",
                },
              ]}
              onPress={() =>
                hasPersonalizacao
                  ? actions.selecionarFotoCapa()
                  : openUpgrade(
                      "pro",
                      "Foto de Capa na Vitrine",
                      "Destaque sua marca com uma foto de capa personalizada no topo do seu perfil com o plano Personal Pro (R$ 39,90/mês).",
                      "vitrine_capa"
                    )
              }
              activeOpacity={0.85}
            >
              {!hasPersonalizacao ? (
                <>
                  <Ionicons name="lock-closed" size={12} color="#FF6B00" />
                  <Text style={[vStyles.previewCoverBtnText, { color: "#FFF" }]}>Capa</Text>
                  <ProBadge tier="pro" />
                </>
              ) : (
                <>
                  <Ionicons name="camera-outline" size={13} color={accent} />
                  <Text style={[vStyles.previewCoverBtnText, { color: accent }]}>
                    {state.capaUrl ? "Trocar Capa" : "Add Capa"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={vStyles.previewBody}>
          <View style={vStyles.previewTopRow}>
            <TouchableOpacity
              style={vStyles.previewAvatarWrap}
              onPress={actions.selecionarFotoPrincipal}
              activeOpacity={0.85}
            >
              <View style={[vStyles.previewAvatarRing, { borderColor: accent }]}>
                {state.fotoUri ? (
                  <Image source={{ uri: state.fotoUri }} style={vStyles.previewAvatarImg} resizeMode="cover" />
                ) : (
                  <Ionicons name="person" size={32} color="#888" />
                )}
              </View>
              <View style={[vStyles.previewAvatarCam, { backgroundColor: accent }]}>
                <Ionicons name="camera" size={12} color="#000" />
              </View>
            </TouchableOpacity>

            <View style={vStyles.previewCounters}>
              <View style={vStyles.previewCounterItem}>
                <Text style={vStyles.previewCounterVal}>{state.publicacoes.length}</Text>
                <Text style={vStyles.previewCounterLabel}>Fotos</Text>
              </View>
              <View style={vStyles.previewCounterItem}>
                <Text style={vStyles.previewCounterVal}>{state.formacoes.length}</Text>
                <Text style={vStyles.previewCounterLabel}>Títulos</Text>
              </View>
            </View>
          </View>

          <Text style={vStyles.previewNome} numberOfLines={1}>
            {state.nome || "Seu Nome Profissional"}
          </Text>

          <View style={vStyles.previewMetaRow}>
            <View style={vStyles.previewMetaItem}>
              <Ionicons name="location-outline" size={12} color={accent} />
              <Text style={vStyles.previewMetaText}>
                {state.cidade ? `${state.bairro ? `${state.bairro}, ` : ""}${state.cidade}` : "Atendimento Online"}
              </Text>
            </View>
            {state.cref ? (
              <View style={vStyles.previewMetaItem}>
                <MaterialCommunityIcons
                  name={isCrefVerificado ? "shield-check" : "card-account-details-outline"}
                  size={12}
                  color={isCrefVerificado ? "#00E676" : "#A1A1AA"}
                />
                <Text style={[vStyles.previewMetaText, isCrefVerificado && { color: "#00E676" }]}>
                  {isCrefVerificado ? "CREF verificado" : "CREF informado"}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={vStyles.previewHeadline} numberOfLines={2}>
            {state.headline || state.bio || "Escreva sua frase de impacto e bio abaixo para ver aqui na hora."}
          </Text>

          <View style={vStyles.paletteSection}>
            <View style={vStyles.paletteHeaderRow}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={vStyles.paletteTitle}>Cor da Sua Marca</Text>
                {!hasPersonalizacao ? <ProBadge tier="pro" /> : null}
              </View>
              <Text style={[vStyles.paletteActiveName, { color: accent }]}>{paletaAtiva.nome}</Text>
            </View>
            <View style={vStyles.paletteRow}>
              {PALETAS_VITRINE.map((pal) => {
                const selecionada = pal.hex.toLowerCase() === accent.toLowerCase();
                return (
                  <TouchableOpacity
                    key={pal.id}
                    style={[vStyles.paletteDotWrap, selecionada && { borderColor: pal.hex }]}
                    onPress={() =>
                      hasPersonalizacao
                        ? actions.setCorDestaque(pal.hex)
                        : openUpgrade(
                            "pro",
                            "Paleta de Cores da Marca",
                            "Personalize a cor de destaque da sua vitrine com o plano Personal Pro (R$ 39,90/mês).",
                            "vitrine_paleta"
                          )
                    }
                    activeOpacity={0.8}
                  >
                    <View style={[vStyles.paletteDot, { backgroundColor: pal.hex }]} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={vStyles.strengthBox}>
            <View style={vStyles.strengthTop}>
              <Text style={vStyles.strengthLabel}>Força da Vitrine</Text>
              <Text style={[vStyles.strengthPct, { color: corForca }]}>{pontosVitrine}% completa</Text>
            </View>
            <View style={vStyles.strengthTrack}>
              <View style={[vStyles.strengthFill, { width: `${Math.max(pontosVitrine, 6)}%`, backgroundColor: corForca }]} />
            </View>
          </View>

          <TouchableOpacity
            style={[vStyles.btnPreviaAlunoFull, { backgroundColor: accentSoft, borderColor: accent }]}
            onPress={() => setPreviewFullAberto(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="eye-outline" size={17} color={accent} />
            <Text style={[vStyles.btnPreviaAlunoText, { color: accent }]}>Ver Prévia Completa do Aluno</Text>
            <Ionicons name="chevron-forward" size={15} color={accent} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={vStyles.subTabsContainer}>
        {subAbas.map((t) => {
          const ativa = subAba === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[
                vStyles.subTabBtn,
                ativa && { backgroundColor: accentSoft, borderColor: accentBorder },
              ]}
              onPress={() => setSubAba(t.id)}
              activeOpacity={0.8}
            >
              <Ionicons name={t.icon as any} size={16} color={ativa ? accent : "#71717A"} />
              <Text style={[vStyles.subTabText, ativa && { color: accent, fontWeight: "900" }]} numberOfLines={1}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>


      {subAba === "visual" && (
        <View>
          <View style={vStyles.cardBlock}>
            <View style={vStyles.blockHeaderRow}>
              <View style={[vStyles.blockIconBadge, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                <Ionicons name="sparkles-outline" size={18} color={accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={vStyles.blockTitle}>Apresentação de Impacto</Text>
                <Text style={vStyles.blockDesc}>Atualiza em tempo real no card acima.</Text>
              </View>
            </View>

            <View style={vStyles.labelRow}>
              <Text style={[vStyles.label, { marginBottom: 0 }]}>Frase de Destaque (Headline)</Text>
              <Text style={vStyles.charCount}>{(state.headline || "").length}/110</Text>
            </View>
            <View style={[vStyles.inputShell, getFocusStyle("headline")]}>
              <Ionicons name="flash-outline" size={17} color={campoFocado === "headline" ? accent : "#666"} />
              <TextInput
                style={vStyles.inputField}
                value={state.headline}
                onChangeText={actions.setHeadline}
                onFocus={() => setCampoFocado("headline")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Ex: Especialista em Emagrecimento e Joelho"
                placeholderTextColor="#555"
                maxLength={110}
                keyboardAppearance="dark"
              />
            </View>

            <View style={vStyles.labelRow}>
              <Text style={[vStyles.label, { marginBottom: 0 }]}>Sobre Você (Bio Completa)</Text>
              <Text style={vStyles.charCount}>{(state.bio || "").length}/450</Text>
            </View>
            <View style={[vStyles.inputShellArea, getFocusStyle("bio"), { marginBottom: 0 }]}>
              <Ionicons
                name="document-text-outline"
                size={17}
                color={campoFocado === "bio" ? accent : "#666"}
                style={{ marginTop: 2 }}
              />
              <TextInput
                style={vStyles.inputTextArea}
                value={state.bio}
                onChangeText={actions.setBio}
                onFocus={() => setCampoFocado("bio")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Conte sua trajetória, resultados que já gerou e como conduz o dia a dia dos alunos..."
                placeholderTextColor="#555"
                multiline
                maxLength={450}
                keyboardAppearance="dark"
              />
            </View>
          </View>

          <View style={vStyles.cardBlock}>
            <View style={vStyles.blockHeaderRow}>
              <View style={[vStyles.blockIconBadge, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                <Ionicons name="diamond-outline" size={18} color={accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={vStyles.blockTitle}>Seu Método & Diferenciais</Text>
                <Text style={vStyles.blockDesc}>Exibido em destaque na aba Autoridade do aluno.</Text>
              </View>
            </View>

            <Text style={vStyles.label}>Nome do Método (Opcional)</Text>
            <View style={[vStyles.inputShell, getFocusStyle("metodoTitulo")]}>
              <Ionicons name="trophy-outline" size={17} color={campoFocado === "metodoTitulo" ? accent : "#666"} />
              <TextInput
                style={vStyles.inputField}
                value={state.metodoTitulo}
                onChangeText={actions.setMetodoTitulo}
                onFocus={() => setCampoFocado("metodoTitulo")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Ex: Protocolo Constância 360"
                placeholderTextColor="#555"
                maxLength={60}
                keyboardAppearance="dark"
              />
            </View>

            <Text style={vStyles.label}>Como Funciona o Acompanhamento</Text>
            <View style={[vStyles.inputShellArea, getFocusStyle("metodoDesc")]}>
              <Ionicons
                name="layers-outline"
                size={17}
                color={campoFocado === "metodoDesc" ? accent : "#666"}
                style={{ marginTop: 2 }}
              />
              <TextInput
                style={vStyles.inputTextArea}
                value={state.metodoDescricao}
                onChangeText={actions.setMetodoDescricao}
                onFocus={() => setCampoFocado("metodoDesc")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Explique a montagem dos treinos, ajustes semanais e suporte..."
                placeholderTextColor="#555"
                multiline
                maxLength={350}
                keyboardAppearance="dark"
              />
            </View>

            <Text style={vStyles.label}>Sugestões rápidas (toque para marcar)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={vStyles.quickChipsScroll}>
              {SUGESTOES_DIFERENCIAIS.map((sug) => {
                const jaTem = state.diferenciaisLista.some((d: string) => d.toLowerCase() === sug.toLowerCase());
                return (
                  <TouchableOpacity
                    key={sug}
                    style={[vStyles.quickChip, jaTem && vStyles.quickChipAdded]}
                    onPress={() => handleAddDiferencial(sug)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={jaTem ? "checkmark-circle" : "add-circle-outline"}
                      size={14}
                      color={jaTem ? "#00E676" : accent}
                    />
                    <Text style={[vStyles.quickChipText, jaTem && vStyles.quickChipTextAdded]}>{sug}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {state.diferenciaisLista.length > 0 && (
              <View style={{ marginBottom: 8 }}>
                {state.diferenciaisLista.map((dif: string, idx: number) => (
                  <View key={idx} style={vStyles.itemRow}>
                    <Ionicons name="checkmark-circle" size={17} color="#00E676" />
                    <Text style={[vStyles.itemTitle, { flex: 1 }]}>{dif}</Text>
                    <TouchableOpacity style={vStyles.btnTrash} onPress={() => actions.removerDiferencial(idx)}>
                      <Ionicons name="trash-outline" size={15} color="#FF3B30" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            <Text style={vStyles.label}>Adicionar diferencial personalizado</Text>
            <View style={vStyles.inlineInputRow}>
              <View style={[vStyles.inputShell, getFocusStyle("novoDif"), { flex: 1, marginBottom: 0 }]}>
                <Ionicons name="checkmark-done-outline" size={17} color={campoFocado === "novoDif" ? accent : "#666"} />
                <TextInput
                  style={vStyles.inputField}
                  value={novoDif}
                  onChangeText={setNovoDif}
                  onFocus={() => setCampoFocado("novoDif")}
                  onBlur={() => setCampoFocado(null)}
                  placeholder="Digite e toque em + Add"
                  placeholderTextColor="#555"
                  returnKeyType="done"
                  onSubmitEditing={() => handleAddDiferencial()}
                  keyboardAppearance="dark"
                />
              </View>
              <TouchableOpacity
                style={[
                  vStyles.btnInlineAdd,
                  novoDif.trim()
                    ? { backgroundColor: accentSoft, borderColor: accent }
                    : vStyles.btnInlineAddDisabled,
                ]}
                onPress={() => handleAddDiferencial()}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={16} color={novoDif.trim() ? accent : "#666"} />
                <Text style={[vStyles.btnInlineAddText, { color: novoDif.trim() ? accent : "#666" }]}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              vStyles.cardBlock,
              {
                backgroundColor: planAccent.isElite ? "#12101A" : "#111115",
                borderColor: planAccent.border,
              },
            ]}
          >
            <View style={vStyles.blockHeaderRow}>
              <View
                style={[
                  vStyles.blockIconBadge,
                  { backgroundColor: planAccent.soft, borderColor: planAccent.border },
                ]}
              >
                <Ionicons
                  name="videocam-outline"
                  size={18}
                  color={planAccent.isElite ? planAccent.primaryStrong : planAccent.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={vStyles.blockTitle}>Vídeo Pitch na Vitrine</Text>
                  {!hasVideoPitch ? <ProBadge tier="elite" /> : null}
                </View>
                <Text style={vStyles.blockDesc}>Apresente seu método em vídeo curto direto no topo do seu perfil.</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                vStyles.btnOutlineAccent,
                { backgroundColor: planAccent.soft, borderColor: planAccent.primary },
              ]}
              onPress={() =>
                hasVideoPitch
                  ? actions.mostrarFeedback("info", "Vídeo Pitch Elite", "Seu plano Elite libera o Vídeo Pitch. Em breve você poderá enviar o vídeo direto aqui.")
                  : openUpgrade(
                      "elite",
                      "Vídeo Pitch na Vitrine",
                      "Grave ou envie um vídeo de apresentação no topo da sua vitrine para aumentar sua conversão no Match. Exclusivo do Personal Elite (R$ 79,90/mês).",
                      "vitrine_video_pitch"
                    )
              }
              activeOpacity={0.85}
            >
              <Ionicons
                name={hasVideoPitch ? "videocam" : "lock-closed"}
                size={16}
                color={planAccent.isElite ? planAccent.primaryStrong : planAccent.primary}
              />
              <Text
                style={[
                  vStyles.btnOutlineAccentText,
                  { color: planAccent.isElite ? "#C4B5FD" : planAccent.primary },
                ]}
              >
                {hasVideoPitch ? "Configurar Vídeo Pitch" : "Desbloquear Vídeo Pitch (Elite)"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}


      {subAba === "formacao" && (
        <View>
          <View style={vStyles.cardBlock}>
            <View style={vStyles.blockHeaderRow}>
              <View style={[vStyles.blockIconBadge, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                <Ionicons name="school-outline" size={18} color={accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={vStyles.blockTitle}>Formação & Certificações</Text>
                <Text style={vStyles.blockDesc}>Graduação, pós-graduações e especializações técnicas.</Text>
              </View>
            </View>

            {state.formacoes.map((f: FormacaoSetupItem, idx: number) => (
              <View key={f.id} style={vStyles.timelineRow}>
                <View style={vStyles.timelineRail}>
                  <View style={[vStyles.timelineDot, { backgroundColor: accent }]} />
                  {idx < state.formacoes.length - 1 && <View style={vStyles.timelineLine} />}
                </View>
                <View style={[vStyles.itemRow, { flex: 1, marginBottom: 0 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={vStyles.itemTitle}>{f.titulo}</Text>
                    <Text style={vStyles.itemSub}>
                      {f.instituicao}
                      {f.ano ? ` • ${f.ano}` : ""}
                    </Text>
                  </View>
                  <TouchableOpacity style={vStyles.btnTrash} onPress={() => actions.removerFormacao(f.id)}>
                    <Ionicons name="trash-outline" size={15} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <Text style={[vStyles.label, { marginTop: 8 }]}>Curso / Graduação</Text>
            <View style={[vStyles.inputShell, getFocusStyle("formTitulo")]}>
              <Ionicons name="ribbon-outline" size={17} color={campoFocado === "formTitulo" ? accent : "#666"} />
              <TextInput
                style={vStyles.inputField}
                value={formTitulo}
                onChangeText={setFormTitulo}
                onFocus={() => setCampoFocado("formTitulo")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Ex: Pós-graduação em Biomecânica"
                placeholderTextColor="#555"
                keyboardAppearance="dark"
              />
            </View>

            <Text style={vStyles.label}>Instituição</Text>
            <View style={[vStyles.inputShell, getFocusStyle("formInst")]}>
              <Ionicons name="business-outline" size={17} color={campoFocado === "formInst" ? accent : "#666"} />
              <TextInput
                style={vStyles.inputField}
                value={formInst}
                onChangeText={setFormInst}
                onFocus={() => setCampoFocado("formInst")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Ex: USP / FMU / Uninove"
                placeholderTextColor="#555"
                keyboardAppearance="dark"
              />
            </View>

            <Text style={vStyles.label}>Ano de conclusão (Opcional)</Text>
            <View style={[vStyles.inputShell, getFocusStyle("formAno")]}>
              <Ionicons name="calendar-outline" size={17} color={campoFocado === "formAno" ? accent : "#666"} />
              <TextInput
                style={vStyles.inputField}
                value={formAno}
                onChangeText={setFormAno}
                onFocus={() => setCampoFocado("formAno")}
                onBlur={() => setCampoFocado(null)}
                placeholder="Ex: 2024"
                placeholderTextColor="#555"
                keyboardType="numeric"
                maxLength={4}
                keyboardAppearance="dark"
              />
            </View>

            <TouchableOpacity
              style={[vStyles.btnOutlineAccent, { backgroundColor: accentSoft, borderColor: accent }]}
              onPress={handleAddFormacao}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={17} color={accent} />
              <Text style={[vStyles.btnOutlineAccentText, { color: accent }]}>Adicionar Formação</Text>
            </TouchableOpacity>
          </View>

          <View style={vStyles.cardBlock}>
            <View style={vStyles.blockHeaderRow}>
              <View style={[vStyles.blockIconBadge, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                <Ionicons name="star-outline" size={18} color={accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={vStyles.blockTitle}>Depoimentos Fixados</Text>
                <Text style={vStyles.blockDesc}>Toque nas avaliações reais para fixá-las no topo.</Text>
              </View>
            </View>

            {state.avaliacoes.length === 0 ? (
              <View style={vStyles.emptyInline}>
                <Ionicons name="chatbubble-ellipses-outline" size={24} color="#555" style={{ marginBottom: 6 }} />
                <Text style={[vStyles.itemSub, { textAlign: "center" }]}>
                  Assim que seus alunos avaliarem seu trabalho, você poderá fixar os melhores depoimentos aqui.
                </Text>
              </View>
            ) : (
              state.avaliacoes.map((av: any) => {
                const fixado = state.depoimentosFixados.includes(av.id);
                return (
                  <TouchableOpacity
                    key={av.id}
                    style={[
                      vStyles.itemRow,
                      fixado && { borderColor: accent, backgroundColor: hexToRgba(accent, 0.08) },
                    ]}
                    onPress={() => actions.toggleFixarDepoimento(av.id)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={fixado ? "pin" : "pin-outline"} size={18} color={fixado ? accent : "#666"} />
                    <View style={{ flex: 1 }}>
                      <Text style={vStyles.itemTitle}>
                        {av.usuarios?.nome || "Aluno"} • {av.nota}★
                      </Text>
                      <Text style={vStyles.itemSub} numberOfLines={2}>
                        {av.comentario || "Sem comentário escrito."}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      )}


      {subAba === "resultados" && (
        <View style={vStyles.cardBlock}>
          <View style={vStyles.blockHeaderRow}>
            <View style={[vStyles.blockIconBadge, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
              <Ionicons name="grid-outline" size={18} color={accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={vStyles.blockTitle}>Feed de Resultados (Grid 3x3)</Text>
              <Text style={vStyles.blockDesc}>Toque em qualquer foto para editar selo, categoria ou legenda.</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              vStyles.gridHeaderAction,
              {
                borderColor: fotosExtrasBloqueado ? "rgba(255, 107, 0, 0.4)" : accentBorder,
              },
            ]}
            onPress={abrirModalNovoPost}
            activeOpacity={0.85}
          >
            <View style={[vStyles.gridHeaderIconRing, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
              <Ionicons name={fotosExtrasBloqueado ? "lock-closed" : "images-outline"} size={18} color={accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={vStyles.gridHeaderActionText}>Adicionar foto / resultado</Text>
              <Text style={vStyles.gridHeaderActionSub}>
                {fotosExtrasBloqueado
                  ? "1ª foto grátis inclusa • Ilimitadas no Personal Pro"
                  : "Antes e depois, treinos, espaço ou certificações"}
              </Text>
            </View>
            {fotosExtrasBloqueado ? (
              <ProBadge tier="pro" />
            ) : (
              <Ionicons name="add-circle" size={22} color={accent} />
            )}
          </TouchableOpacity>

          {state.publicacoes.length === 0 ? (
            <View style={vStyles.emptyInline}>
              <View style={vStyles.emptyIconRing}>
                <Ionicons name="images-outline" size={24} color={accent} />
              </View>
              <Text style={[vStyles.itemTitle, { marginBottom: 4 }]}>Sua galeria de resultados está vazia</Text>
              <Text style={[vStyles.itemSub, { textAlign: "center" }]}>
                Adicione sua primeira foto de resultado, treino ou espaço para multiplicar o interesse dos alunos no Match.
              </Text>
            </View>
          ) : (
            <View style={vStyles.grid3x3}>
              {state.publicacoes.map((pub: PublicacaoSetupItem) => (
                <TouchableOpacity
                  key={pub.id}
                  style={vStyles.gridTile}
                  onPress={() => abrirModalEditarPost(pub)}
                  activeOpacity={0.88}
                >
                  <Image source={{ uri: pub.imagem_url }} style={vStyles.gridTileImg} resizeMode="cover" />

                  <View style={vStyles.gridTileTopLeft}>
                    <Text style={[vStyles.gridTileCatText, { color: accent }]}>
                      {LABEL_CAT_CURTA[pub.categoria] || "Foto"}
                    </Text>
                  </View>

                  <View style={vStyles.gridTileActions}>
                    <TouchableOpacity
                      style={vStyles.gridMiniBtn}
                      onPress={() => actions.toggleFixarPublicacao(pub.id)}
                    >
                      <Ionicons
                        name={pub.fixado ? "pin" : "pin-outline"}
                        size={13}
                        color={pub.fixado ? accent : "#FFF"}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={vStyles.gridMiniBtn}
                      onPress={() => confirmarExcluirFoto(pub.id)}
                    >
                      <Ionicons name="trash-outline" size={13} color="#FF3B30" />
                    </TouchableOpacity>
                  </View>

                  {pub.metrica_destaque ? (
                    <LinearGradient colors={["transparent", "rgba(0,0,0,0.88)"]} style={vStyles.gridMetricBar}>
                      <Text style={vStyles.gridMetricText} numberOfLines={1}>
                        {pub.metrica_destaque}
                      </Text>
                    </LinearGradient>
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      <Modal visible={modalPostAberto} animationType="slide" onRequestClose={() => setModalPostAberto(false)}>
        <KeyboardAvoidingView style={vStyles.modalOverlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={vStyles.modalHeader}>
            <View>
              <Text style={[vStyles.modalSub, { color: accent }]}>GRID DA VITRINE</Text>
              <Text style={vStyles.modalTitle}>{editandoPost ? "Editar Publicação" : "Adicionar Foto / Resultado"}</Text>
            </View>
            <TouchableOpacity style={vStyles.btnFecharModal} onPress={() => setModalPostAberto(false)}>
              <Ionicons name="close" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={vStyles.modalScroll} keyboardShouldPersistTaps="handled">
            <TouchableOpacity
              style={[vStyles.pickerBox, { borderColor: postUri ? accentBorder : "#262634" }]}
              onPress={!editandoPost ? escolherFotoPost : undefined}
              activeOpacity={editandoPost ? 1 : 0.85}
            >
              {postUri ? (
                <>
                  <Image source={{ uri: postUri }} style={vStyles.previewCoverImg} resizeMode="cover" />
                  {!editandoPost ? (
                    <View style={[vStyles.pickerChangeBadge, { borderColor: accentBorder }]}>
                      <Ionicons name="camera-outline" size={14} color={accent} />
                      <Text style={[vStyles.pickerCtaPillText, { color: accent }]}>Trocar foto</Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <>
                  <View style={[vStyles.pickerIconRing, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                    <Ionicons name="images-outline" size={26} color={accent} />
                  </View>
                  <Text style={vStyles.itemTitle}>Foto da publicação</Text>
                  <Text style={[vStyles.itemSub, { marginTop: 3 }]}>Antes e depois, treino, espaço ou certificado</Text>
                  <View style={[vStyles.pickerCtaPill, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                    <Ionicons name="add-circle-outline" size={15} color={accent} />
                    <Text style={[vStyles.pickerCtaPillText, { color: accent }]}>Adicionar foto / resultado</Text>
                  </View>
                </>
              )}
            </TouchableOpacity>

            <Text style={vStyles.label}>Categoria</Text>
            <View style={vStyles.catsRow}>
              {CATEGORIAS_PUBLICACAO.map((cat) => {
                const ativo = postCat === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[vStyles.catChip, ativo && { backgroundColor: accentSoft, borderColor: accent }]}
                    onPress={() => setPostCat(cat.id)}
                  >
                    <Ionicons name={cat.icon as any} size={14} color={ativo ? accent : "#8E8E93"} />
                    <Text style={[vStyles.catChipText, ativo && { color: accent, fontWeight: "900" }]}>{cat.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={vStyles.label}>Selo de Resultado sobre a foto (Opcional)</Text>
            <View style={vStyles.inputShell}>
              <Ionicons name="trending-up" size={17} color={accent} />
              <TextInput
                style={vStyles.inputField}
                value={postMetrica}
                onChangeText={setPostMetrica}
                placeholder="Ex: -8kg em 12 semanas ou +4kg massa"
                placeholderTextColor="#555"
                maxLength={32}
                keyboardAppearance="dark"
              />
            </View>

            <Text style={vStyles.label}>Título curto (Opcional)</Text>
            <View style={vStyles.inputShell}>
              <Ionicons name="text-outline" size={17} color="#777" />
              <TextInput
                style={vStyles.inputField}
                value={postTitulo}
                onChangeText={setPostTitulo}
                placeholder="Ex: Recomposição Corporal — Consultoria Online"
                placeholderTextColor="#555"
                maxLength={60}
                keyboardAppearance="dark"
              />
            </View>

            <Text style={vStyles.label}>Legenda / Contexto (Opcional)</Text>
            <View style={vStyles.inputShellArea}>
              <Ionicons name="document-text-outline" size={17} color="#777" style={{ marginTop: 2 }} />
              <TextInput
                style={vStyles.inputTextArea}
                value={postLegenda}
                onChangeText={setPostLegenda}
                placeholder="Explique a estratégia, frequência de treinos e evolução alcançada..."
                placeholderTextColor="#555"
                multiline
                maxLength={350}
                keyboardAppearance="dark"
              />
            </View>

            <View style={vStyles.switchRow}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={vStyles.itemTitle}>Fixar no topo da vitrine</Text>
                <Text style={vStyles.itemSub}>Mantém esta foto em primeiro lugar no seu perfil.</Text>
              </View>
              <Switch
                value={postFixado}
                onValueChange={setPostFixado}
                trackColor={{ false: "#22222A", true: hexToRgba(accent, 0.45) }}
                thumbColor={postFixado ? accent : "#777"}
              />
            </View>

            <TouchableOpacity
              style={[vStyles.btnOutlineAccent, { backgroundColor: accentSoft, borderColor: accent }]}
              onPress={confirmarPost}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color={accent} />
              <Text style={[vStyles.btnOutlineAccentText, { color: accent }]}>
                {editandoPost ? "Salvar Alterações da Foto" : "Adicionar ao Grid"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <VitrineLivePreviewModal
        visible={previewFullAberto}
        onClose={() => setPreviewFullAberto(false)}
        state={state}
      />

      <FeedbackModal
        visible={fotoParaExcluir !== null}
        variant="danger"
        title="Remover foto?"
        message="Ela será removida da sua vitrine quando você salvar."
        confirmText="Remover"
        cancelText="Cancelar"
        onConfirm={handleConfirmarExclusao}
        onCancel={() => setFotoParaExcluir(null)}
      />

      <UpgradeModal
        visible={upgradeModal.visible}
        tier={upgradeModal.tier}
        title={upgradeModal.title}
        description={upgradeModal.description}
        origin={upgradeModal.origin}
        onClose={() => setUpgradeModal((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}