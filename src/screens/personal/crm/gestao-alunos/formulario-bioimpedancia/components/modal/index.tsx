import React from "react";
import { Image, Modal, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../../../../../../components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Botao } from "../../../../../../../components/ui/botao";
import { FeedbackModal, type FeedbackModalVariant } from "../../../../../../../components/ui/feedback-modal";
import { ProBadge } from "../../../../../../../components/ui/pro-badge";
import { theme } from "../../../../../../../theme/theme";
import { mStyles } from "./styles";
import { ModalScroll } from "../../../../../../../components/ui/modal-scroll";

export type BioFeedbackTipo = "error" | "warning" | "success" | "info";

export interface BioFeedbackState {
  visivel: boolean;
  tipo: BioFeedbackTipo;
  kicker?: string;
  titulo: string;
  mensagem: string;
}

interface BioModalsProps {
  modalEscolhaVisivel: boolean;
  iaBloqueada: boolean;
  onFecharEscolha: () => void;
  onEscolherIA: () => void;
  onEscolherManual: () => void;
  modalOrigemVisivel: boolean;
  onFecharOrigem: () => void;
  onEscolherPdf: () => void;
  onEscolherGaleria: () => void;
  onEscolherCamera: () => void;
  previewImagemUri: string | null;
  onFecharPreviewImagem: () => void;
  feedback: BioFeedbackState;
  onFecharFeedback: () => void;
  modalSucessoVisivel: boolean;
  resumoSalvo: {
    peso: string;
    gordura: string;
    mme: string;
    data: string;
    viaIA: boolean;
  } | null;
  onConcluirSucesso: () => void;
}

const mapVariant = (tipo: BioFeedbackTipo): FeedbackModalVariant => {
  if (tipo === "error") return "danger";
  return tipo;
};

export function BioModals({
  modalEscolhaVisivel,
  iaBloqueada,
  onFecharEscolha,
  onEscolherIA,
  onEscolherManual,
  modalOrigemVisivel,
  onFecharOrigem,
  onEscolherPdf,
  onEscolherGaleria,
  onEscolherCamera,
  previewImagemUri,
  onFecharPreviewImagem,
  feedback,
  onFecharFeedback,
  modalSucessoVisivel,
  resumoSalvo,
  onConcluirSucesso,
}: BioModalsProps) {
  return (
    <>
      <Modal visible={modalEscolhaVisivel} transparent animationType="slide" onRequestClose={onFecharEscolha}>
        <View style={mStyles.sheetOverlay}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onFecharEscolha} />
          <View style={mStyles.sheetBox}>
            <ModalScroll>
            <View style={mStyles.sheetHandle} />
            <Text style={mStyles.sheetKicker}>NOVA BIOIMPEDÂNCIA</Text>
            <Text style={mStyles.sheetTitle}>Como deseja registrar?</Text>
            <Text style={mStyles.sheetSub}>
              Escolha leitura automática por IA ou preenchimento manual dos indicadores.
            </Text>

            <TouchableOpacity style={mStyles.optionBtn} onPress={onEscolherIA} activeOpacity={0.82}>
              <View style={mStyles.optionIconBox}>
                <Ionicons name="scan-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={mStyles.optionTitle}>Ler Laudo com IA</Text>
                <Text style={mStyles.optionDesc}>Envie PDF ou foto (InBody, Tanita, Omron e outros)</Text>
              </View>
              {iaBloqueada ? <ProBadge tier="pro" /> : <Ionicons name="chevron-forward" size={18} color="#FF6B00" />}
            </TouchableOpacity>

            <TouchableOpacity style={mStyles.optionBtn} onPress={onEscolherManual} activeOpacity={0.82}>
              <View style={mStyles.optionIconBox}>
                <Ionicons name="create-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={mStyles.optionTitle}>Preencher Manual</Text>
                <Text style={mStyles.optionDesc}>Informe peso, gordura, massa muscular e opcionais</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#52525B" />
            </TouchableOpacity>

            <Botao title="Cancelar" variant="ghost" size="sm" onPress={onFecharEscolha} style={{ marginTop: 6 }} />
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <Modal visible={modalOrigemVisivel} transparent animationType="slide" onRequestClose={onFecharOrigem}>
        <View style={mStyles.sheetOverlay}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onFecharOrigem} />
          <View style={mStyles.sheetBox}>
            <ModalScroll>
            <View style={mStyles.sheetHandle} />
            <Text style={mStyles.sheetKicker}>LEITURA INTELIGENTE POR IA</Text>
            <Text style={mStyles.sheetTitle}>Enviar Laudo</Text>
            <Text style={mStyles.sheetSub}>
              Você poderá revisar todos os números antes de salvar no histórico.
            </Text>

            <TouchableOpacity style={mStyles.optionBtn} onPress={onEscolherPdf} activeOpacity={0.82}>
              <View style={mStyles.optionIconBox}>
                <Ionicons name="document-text-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={mStyles.optionTitle}>Importar PDF do Exame</Text>
                <Text style={mStyles.optionDesc}>Laudo oficial em PDF (InBody, clínicas, apps)</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#52525B" />
            </TouchableOpacity>

            <TouchableOpacity style={mStyles.optionBtn} onPress={onEscolherGaleria} activeOpacity={0.82}>
              <View style={mStyles.optionIconBox}>
                <Ionicons name="images-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={mStyles.optionTitle}>Escolher Foto da Galeria</Text>
                <Text style={mStyles.optionDesc}>Print de tela ou foto nítida do laudo impresso</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#52525B" />
            </TouchableOpacity>

            <TouchableOpacity style={mStyles.optionBtn} onPress={onEscolherCamera} activeOpacity={0.82}>
              <View style={mStyles.optionIconBox}>
                <Ionicons name="camera-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={mStyles.optionTitle}>Fotografar Laudo Agora</Text>
                <Text style={mStyles.optionDesc}>Tire uma foto bem iluminada da folha completa</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#52525B" />
            </TouchableOpacity>

            <Botao title="Cancelar" variant="ghost" size="sm" onPress={onFecharOrigem} style={{ marginTop: 6 }} />
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(previewImagemUri)} transparent animationType="fade" onRequestClose={onFecharPreviewImagem}>
        <View style={mStyles.previewOverlay}>
          <BlurView intensity={55} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={mStyles.previewHeader}>
            <Text style={mStyles.previewTitle}>Documento Original</Text>
            <TouchableOpacity style={mStyles.previewCloseBtn} onPress={onFecharPreviewImagem} activeOpacity={0.8}>
              <Ionicons name="close" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>
          {previewImagemUri ? (
            <Image source={{ uri: previewImagemUri }} style={mStyles.previewImage} resizeMode="contain" />
          ) : null}
        </View>
      </Modal>

      <FeedbackModal
        visible={Boolean(feedback.visivel)}
        variant={mapVariant(feedback.tipo)}
        kicker={feedback.kicker}
        title={feedback.titulo}
        message={feedback.mensagem}
        confirmText="Entendi"
        onConfirm={onFecharFeedback}
      />

      <Modal visible={modalSucessoVisivel} transparent animationType="fade" onRequestClose={onConcluirSucesso}>
        <View style={mStyles.overlay}>
          <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[mStyles.card, { borderColor: "rgba(0, 230, 118, 0.45)" }]}>
            <ModalScroll centered>
              <View style={[mStyles.iconRing, { backgroundColor: "rgba(0, 230, 118, 0.12)", borderColor: "rgba(0, 230, 118, 0.5)" }]}>
                <Ionicons name="body" size={32} color="#00E676" />
              </View>
              <Text style={[mStyles.kicker, { color: "#00E676" }]}>
                {resumoSalvo?.viaIA ? "LEITURA IA CONFIRMADA" : "AVALIAÇÃO REGISTRADA"}
              </Text>
              <Text style={mStyles.title}>Bioimpedância salva!</Text>
              <Text style={mStyles.subtitle}>
                Avaliação de <Text style={{ color: "#FFF", fontWeight: "800" }}>{resumoSalvo?.data}</Text> adicionada ao histórico.
              </Text>

              {resumoSalvo ? (
                <View style={mStyles.summaryBox}>
                  <View style={mStyles.summaryCol}>
                    <Text style={mStyles.summaryVal}>{resumoSalvo.peso}</Text>
                    <Text style={mStyles.summaryLbl}>PESO</Text>
                  </View>
                  <View style={mStyles.summaryDiv} />
                  <View style={mStyles.summaryCol}>
                    <Text style={[mStyles.summaryVal, { color: theme.colors.primary }]}>{resumoSalvo.gordura}</Text>
                    <Text style={mStyles.summaryLbl}>GORDURA</Text>
                  </View>
                  <View style={mStyles.summaryDiv} />
                  <View style={mStyles.summaryCol}>
                    <Text style={[mStyles.summaryVal, { color: "#00E676" }]}>{resumoSalvo.mme}</Text>
                    <Text style={mStyles.summaryLbl}>MASSA MUSC.</Text>
                  </View>
                </View>
              ) : null}

              <Botao
                title="Concluir"
                variant="primary"
                onPress={onConcluirSucesso}
                iconLeft={<Ionicons name="checkmark-done" size={18} color={theme.colors.primary} />}
              />
            </ModalScroll>
          </View>
        </View>
      </Modal>
    </>
  );
}
