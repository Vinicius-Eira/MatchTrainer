import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal,
  PixelRatio,
  Platform,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Sharing from "expo-sharing";
import ViewShot from "react-native-view-shot";
import { FeedbackModal, type FeedbackModalVariant } from "../../../../../../components/ui/feedback-modal";
import { Text } from "../../../../../../components/ui/text";
import { getSafeBottomPadding, getSafeTopPadding } from "../../../../../../utils/responsive";
import type { DadosCarteira } from "../dados-carteira";
import type { BusinessKPIs } from "../use-painel-crescimento";
import {
  DICA_PADRAO,
  dicaLimpa,
  ModalidadeAvaliacao,
  montarLegenda,
  TipoCard,
  TIPOS_CARD,
  VAGAS_MAXIMO,
  VAGAS_MINIMO,
} from "./conteudo-cards";
import { ControlesExtras } from "./controles-extras";
import { StoryCard } from "./story-card";
import { ALTURA_CARD, LARGURA_CARD, styles } from "./styles";

interface ModalEstudioMarcaProps {
  visible: boolean;
  onClose: () => void;
  kpis: BusinessKPIs | null;
  carteira: DadosCarteira | null;
  cardSemAssinatura: boolean;
  onRemoverAssinatura: () => void;
}

const COR_PADRAO = "#FF6B00";
const DIVISOR_EXPORTACAO = Platform.OS === "ios" ? PixelRatio.get() : 1;
const OPCOES_CAPTURA = {
  format: "png" as const,
  quality: 1,
  width: 1080 / DIVISOR_EXPORTACAO,
  height: 1920 / DIVISOR_EXPORTACAO,
};

export function ModalEstudioMarca({
  visible,
  onClose,
  kpis,
  carteira,
  cardSemAssinatura,
  onRemoverAssinatura,
}: ModalEstudioMarcaProps) {
  const insets = useSafeAreaInsets();
  const viewShotRef = useRef<any>(null);
  const [tipoCard, setTipoCard] = useState<TipoCard>("agenda");
  const [depIndex, setDepIndex] = useState(0);
  const [ocultarIdentidade, setOcultarIdentidade] = useState(true);
  const [vagas, setVagas] = useState(VAGAS_MINIMO);
  const [dica, setDica] = useState(DICA_PADRAO);
  const [modalidadeAvaliacao, setModalidadeAvaliacao] = useState<ModalidadeAvaliacao>("ambos");
  const [escala, setEscala] = useState(0);
  const [exportando, setExportando] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: "warning", title: "", message: "" });

  const depoimentos = carteira?.depoimentos || [];
  const depoimento = depoimentos[depIndex] || depoimentos[0] || null;
  const indiceAtual = depoimento ? depoimentos.indexOf(depoimento) : 0;
  const cor = cardSemAssinatura ? carteira?.corMarca || COR_PADRAO : COR_PADRAO;

  let motivoVazio: string | null = null;
  if ((tipoCard === "depoimento" || tipoCard === "marco") && !carteira) {
    motivoVazio = "Não foi possível carregar seus dados agora. Feche o estúdio e puxe a tela para baixo.";
  } else if (tipoCard === "depoimento" && !depoimento) {
    motivoVazio =
      "Você ainda não tem avaliação de 4 ou 5 estrelas com comentário. Assim que um aluno avaliar, o card fica pronto aqui.";
  } else if (tipoCard === "marco" && !carteira?.treinosConcluidosTotal) {
    motivoVazio = "Quando seus alunos concluírem treinos no app, o marco aparece aqui com o número real.";
  } else if ((tipoCard === "apresentacao" || tipoCard === "avaliacao") && !kpis?.marca?.perfil) {
    motivoVazio = "Não foi possível carregar seu perfil agora. Feche o estúdio e puxe a tela para baixo.";
  } else if (tipoCard === "dica" && !dicaLimpa(dica)) {
    motivoVazio = "Escreva sua dica no campo abaixo para gerar o card.";
  }

  const ajustarEscala = (evento: LayoutChangeEvent) => {
    const { width, height } = evento.nativeEvent.layout;
    const larguraUtil = Math.max(width - 8, 120);
    const alturaUtil = Math.max(height - 8, 180);
    setEscala(Math.min(larguraUtil / LARGURA_CARD, alturaUtil / ALTURA_CARD, 1));
  };

  const mostrarFeedback = (variant: FeedbackModalVariant, title: string, message: string) =>
    setFeedback({ visible: true, variant, title, message });

  const compartilhar = async () => {
    setExportando(true);
    try {
      const uri = await viewShotRef.current?.capture?.();
      if (!uri) throw new Error("Não foi possível gerar a imagem.");

      if (!(await Sharing.isAvailableAsync())) {
        mostrarFeedback(
          "warning",
          "Indisponível",
          "O compartilhamento nativo não está disponível neste dispositivo."
        );
        return;
      }

      await Clipboard.setStringAsync(
        montarLegenda({
          tipo: tipoCard,
          perfil: kpis?.marca?.perfil,
          carteira,
          depoimento,
          ocultarIdentidade,
          vagas,
          comAssinatura: !cardSemAssinatura,
          dica,
          modalidadeAvaliacao,
        })
      );
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        UTI: "public.png",
        dialogTitle: "Compartilhar card",
      });
    } catch (error: any) {
      mostrarFeedback("danger", "Erro", error?.message || "Não foi possível exportar o card.");
    } finally {
      setExportando(false);
    }
  };

  const trocarDepoimento = (passo: number) =>
    setDepIndex((indiceAtual + passo + depoimentos.length) % depoimentos.length);

  const larguraPreview = Math.round(LARGURA_CARD * escala);
  const alturaPreview = Math.round(ALTURA_CARD * escala);
  const alturaGuiaStories = Math.max(32, Math.round(alturaPreview * 0.145));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <SafeAreaView style={styles.overlay} edges={["left", "right"]}>
        <View style={[styles.header, { paddingTop: getSafeTopPadding(insets.top, 10) }]}>
          <View style={styles.headerTextos}>
            <Text style={styles.headerSub} numberOfLines={1}>
              ESTÚDIO MATCHTRAINER • 9:16
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.headerTitle}>
              Cards para Stories & WhatsApp
            </Text>
          </View>
          <TouchableOpacity
            style={styles.btnFechar}
            onPress={onClose}
            activeOpacity={0.75}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Fechar estúdio"
          >
            <Ionicons name="close" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        {[TIPOS_CARD.slice(0, 3), TIPOS_CARD.slice(3)].map((linha, indiceLinha) => (
        <View key={indiceLinha} style={[styles.templateRow, indiceLinha > 0 && { paddingTop: 0 }]}>
          {linha.map((item) => {
            const ativo = tipoCard === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.templatePill, ativo && styles.templatePillActive]}
                onPress={() => setTipoCard(item.id)}
                activeOpacity={0.8}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.templatePillText, ativo && styles.templatePillTextActive]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        ))}

        <View style={styles.previewWrapper} onLayout={ajustarEscala}>
          {motivoVazio ? (
            <View style={styles.vazioBox}>
              <View style={styles.vazioIconBox}>
                <Ionicons name="images-outline" size={26} color="#FF6B00" />
              </View>
              <Text style={styles.vazioTexto}>{motivoVazio}</Text>
            </View>
          ) : escala > 0 ? (
            <View style={[styles.previewMoldura, { width: larguraPreview, height: alturaPreview }]}>
              <View style={[styles.previewEscala, { transform: [{ scale: escala }] }]}>
                <ViewShot ref={viewShotRef} options={OPCOES_CAPTURA} style={styles.areaCaptura}>
                  <StoryCard
                    tipo={tipoCard}
                    kpis={kpis}
                    carteira={carteira}
                    depoimento={depoimento}
                    ocultarIdentidade={ocultarIdentidade}
                    vagas={vagas}
                    comAssinatura={!cardSemAssinatura}
                    cor={cor}
                    dica={dica}
                    modalidadeAvaliacao={modalidadeAvaliacao}
                  />
                </ViewShot>
              </View>

              <View
                pointerEvents="none"
                style={[styles.storiesSafeGuide, { height: alturaGuiaStories }]}
              >
                <View style={styles.storiesSafePill}>
                  <Ionicons name="link-outline" size={11} color="#A1A1AA" />
                  <Text
                    style={styles.storiesSafeText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                  >
                    Espaço livre para figurinha de Link / Enquete
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>

        {!motivoVazio && tipoCard === "depoimento" ? (
          <View style={styles.controles}>
            {depoimentos.length > 1 ? (
              <View style={styles.depSwitcher}>
                <TouchableOpacity onPress={() => trocarDepoimento(-1)} hitSlop={10} accessibilityLabel="Anterior">
                  <Ionicons name="chevron-back-circle" size={28} color="#FF6B00" />
                </TouchableOpacity>
                <Text style={styles.depSwitchText}>
                  Depoimento {indiceAtual + 1} de {depoimentos.length}
                </Text>
                <TouchableOpacity onPress={() => trocarDepoimento(1)} hitSlop={10} accessibilityLabel="Próximo">
                  <Ionicons name="chevron-forward-circle" size={28} color="#FF6B00" />
                </TouchableOpacity>
              </View>
            ) : null}
            <View style={styles.controleRow}>
              <Text style={styles.controleTexto} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                Ocultar sobrenome e foto do aluno
              </Text>
              <Switch
                value={ocultarIdentidade}
                onValueChange={setOcultarIdentidade}
                trackColor={{ false: "#2A2A36", true: "rgba(255, 107, 0, 0.5)" }}
                thumbColor={ocultarIdentidade ? "#FF6B00" : "#888"}
              />
            </View>
          </View>
        ) : null}

        {tipoCard === "agenda" ? (
          <View style={styles.controles}>
            <View style={styles.controleRow}>
              <Text style={styles.controleTexto} numberOfLines={1}>
                Quantidade de vagas
              </Text>
              <View style={styles.stepper}>
                <TouchableOpacity
                  onPress={() => setVagas((atual) => Math.max(VAGAS_MINIMO, atual - 1))}
                  disabled={vagas <= VAGAS_MINIMO}
                  hitSlop={10}
                  accessibilityLabel="Diminuir vagas"
                >
                  <Ionicons
                    name="remove-circle-outline"
                    size={28}
                    color={vagas <= VAGAS_MINIMO ? "#444" : "#FF6B00"}
                  />
                </TouchableOpacity>
                <Text style={styles.stepperValor}>{vagas}</Text>
                <TouchableOpacity
                  onPress={() => setVagas((atual) => Math.min(VAGAS_MAXIMO, atual + 1))}
                  disabled={vagas >= VAGAS_MAXIMO}
                  hitSlop={10}
                  accessibilityLabel="Aumentar vagas"
                >
                  <Ionicons name="add-circle-outline" size={28} color={vagas >= VAGAS_MAXIMO ? "#444" : "#FF6B00"} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : null}

        <ControlesExtras
          tipo={tipoCard}
          dica={dica}
          onChangeDica={setDica}
          modalidadeAvaliacao={modalidadeAvaliacao}
          onChangeModalidade={setModalidadeAvaliacao}
        />

        <View style={[styles.footerActions, { paddingBottom: getSafeBottomPadding(insets.bottom, 16) }]}>
          <TouchableOpacity
            style={[styles.btnCompartilhar, (exportando || Boolean(motivoVazio)) && styles.btnDesabilitado]}
            onPress={compartilhar}
            disabled={exportando || Boolean(motivoVazio)}
            activeOpacity={0.85}
          >
            {exportando ? (
              <ActivityIndicator size="small" color="#FF6B00" />
            ) : (
              <>
                <Ionicons name="share-social-outline" size={17} color="#FF6B00" />
                <Text style={styles.btnCompartilharText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                  Compartilhar Card + Legenda
                </Text>
              </>
            )}
          </TouchableOpacity>
          {motivoVazio ? null : (
            <Text style={styles.legendaAviso}>A legenda pronta é copiada junto. Cole no post ou na conversa.</Text>
          )}
          {cardSemAssinatura ? null : (
            <TouchableOpacity onPress={onRemoverAssinatura} hitSlop={8} activeOpacity={0.75}>
              <Text style={styles.linkAssinatura}>Remover assinatura do MatchTrainer (Pro/Elite)</Text>
            </TouchableOpacity>
          )}
        </View>

        <FeedbackModal
          visible={feedback.visible}
          variant={feedback.variant}
          title={feedback.title}
          message={feedback.message}
          onConfirm={() => setFeedback((prev) => ({ ...prev, visible: false }))}
        />
      </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
