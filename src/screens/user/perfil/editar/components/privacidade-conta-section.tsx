import { abrirDocumentoLegal } from "../../../../../services/legal/links-legais";
import React, { useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FeedbackModal, type FeedbackModalVariant } from "../../../../../components/ui/feedback-modal";
import { Text } from "../../../../../components/ui/text";
import { useDeleteAccount } from "../../../../../hooks/use-delete-account";
import {
  buscarMeusConsentimentosLGPD,
  buscarPersonalsComAcesso,
  CompartilhamentoPersonal,
  RegistroConsentimento,
  revogarConsentimentoSaudeLGPD,
} from "../../../../../services/lgpd/lgpd-service";
import { supabase } from "../../../../../services/supabase";
import { moderateScale, scale, verticalScale } from "../../../../../utils/responsive";
import { PrivacyModal } from "../../modal";

interface PrivacidadeContaSectionProps {
  navigation: any;
}

export function PrivacidadeContaSection({ navigation }: PrivacidadeContaSectionProps) {
  const deleteAccount = useDeleteAccount();
  const [modalPrivacidadeVisivel, setModalPrivacidadeVisivel] = useState(false);
  const [carregandoPrivacidade, setCarregandoPrivacidade] = useState(false);
  const [revogandoSaude, setRevogandoSaude] = useState(false);
  const [consentimentoSaudeAtivo, setConsentimentoSaudeAtivo] = useState(false);
  const [consentimentos, setConsentimentos] = useState<RegistroConsentimento[]>([]);
  const [personalsComAcesso, setPersonalsComAcesso] = useState<CompartilhamentoPersonal[]>([]);

  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({ visible: false, variant: "info", title: "", message: "" });

  const closeFeedback = () => setFeedback((p) => ({ ...p, visible: false }));
  const showFeedback = (variant: FeedbackModalVariant, title: string, message: string) =>
    setFeedback({ visible: true, variant, title, message });

  const abrirPrivacidade = async () => {
    setModalPrivacidadeVisivel(true);
    setCarregandoPrivacidade(true);
    try {
      const [{ data: { user } }, listaConsent, listaCompartilhamento] = await Promise.all([
        supabase.auth.getUser(),
        buscarMeusConsentimentosLGPD(),
        buscarPersonalsComAcesso(),
      ]);
      setConsentimentos(listaConsent);
      setPersonalsComAcesso(listaCompartilhamento);
      const ultimoSaude = listaConsent.find((c) => c.tipo_consentimento === "dados_saude_match");
      if (ultimoSaude) {
        setConsentimentoSaudeAtivo(Boolean(ultimoSaude.concedido && !ultimoSaude.revogado_em));
      } else if (user) {
        const { data } = await supabase.from("usuarios").select("preferencias").eq("id", user.id).maybeSingle();
        const prefs = data?.preferencias || {};
        const temSaude =
          Array.isArray(prefs.limitacoes) &&
          prefs.limitacoes.some((l: string) => !["nenhuma", "nao_informar"].includes(l));
        setConsentimentoSaudeAtivo(Boolean(prefs.consentimento_saude || temSaude));
      }
    } catch {
      showFeedback("danger", "Erro", "Não foi possível carregar suas informações de privacidade agora.");
    } finally {
      setCarregandoPrivacidade(false);
    }
  };

  const confirmarRevogarSaude = () => {
    setFeedback({
      visible: true,
      variant: "danger",
      title: "Revogar dados de saúde?",
      message: "Seus dados de lesões, gestação e condições clínicas serão removidos das preferências de Match imediatamente.",
      confirmText: "REVOGAR E APAGAR",
      cancelText: "CANCELAR",
      onCancel: closeFeedback,
      onConfirm: async () => {
        closeFeedback();
        setRevogandoSaude(true);
        try {
          await revogarConsentimentoSaudeLGPD();
          setConsentimentoSaudeAtivo(false);
          const atualizados = await buscarMeusConsentimentosLGPD();
          setConsentimentos(atualizados);
          showFeedback("success", "Consentimento Revogado", "Seus dados sensíveis de saúde foram removidos do Match.");
        } catch (err: any) {
          showFeedback("danger", "Erro", err?.message || "Não foi possível revogar o consentimento agora.");
        } finally {
          setRevogandoSaude(false);
        }
      },
    });
  };

  const abrirTermos = () => {
    abrirDocumentoLegal("termos", navigation, "EditarPerfilAluno");
  };

  const abrirPoliticaPrivacidade = () => {
    abrirDocumentoLegal("privacidade", navigation, "EditarPerfilAluno");
  };

  return (
    <View style={ps.wrapper}>
      <Text style={ps.sectionLabel}>PRIVACIDADE E CONTA</Text>

      <View style={ps.card}>
        <TouchableOpacity style={ps.row} onPress={abrirPrivacidade} activeOpacity={0.78}>
          <Ionicons name="shield-checkmark-outline" size={18} color="#00E676" />
          <View style={ps.rowTextWrap}>
            <Text style={ps.rowTitle}>Privacidade e Dados (LGPD)</Text>
            <Text style={ps.rowSub}>Consentimentos e compartilhamento de perfil</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#52525B" />
        </TouchableOpacity>

        <View style={ps.divider} />

        <TouchableOpacity style={ps.row} onPress={abrirTermos} activeOpacity={0.78}>
          <Ionicons name="document-text-outline" size={18} color="#A1A1AA" />
          <View style={ps.rowTextWrap}>
            <Text style={ps.rowTitle}>Termos de Uso</Text>
            <Text style={ps.rowSub}>Condições gerais de uso da plataforma</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#52525B" />
        </TouchableOpacity>

        <View style={ps.divider} />

        <TouchableOpacity style={ps.row} onPress={abrirPoliticaPrivacidade} activeOpacity={0.78}>
          <Ionicons name="lock-closed-outline" size={18} color="#A1A1AA" />
          <View style={ps.rowTextWrap}>
            <Text style={ps.rowTitle}>Política de Privacidade</Text>
            <Text style={ps.rowSub}>Tratamento de dados e seus direitos (LGPD)</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#52525B" />
        </TouchableOpacity>

        <View style={ps.divider} />

        <TouchableOpacity style={ps.row} onPress={deleteAccount.openDeleteModal} activeOpacity={0.78}>
          <Ionicons name="trash-outline" size={18} color="#FF453A" />
          <View style={ps.rowTextWrap}>
            <Text style={[ps.rowTitle, { color: "#FF453A" }]}>Excluir Minha Conta</Text>
            <Text style={ps.rowSub}>Ação permanente e irreversível</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#52525B" />
        </TouchableOpacity>
      </View>

      <PrivacyModal
        visible={modalPrivacidadeVisivel}
        onClose={() => setModalPrivacidadeVisivel(false)}
        carregando={carregandoPrivacidade}
        consentimentoSaudeAtivo={consentimentoSaudeAtivo}
        consentimentos={consentimentos}
        personalsComAcesso={personalsComAcesso}
        revogandoSaude={revogandoSaude}
        onRevogarSaude={confirmarRevogarSaude}
        onAbrirTermos={() => {
          setModalPrivacidadeVisivel(false);
          abrirTermos();
        }}
        onAbrirPrivacidade={() => {
          setModalPrivacidadeVisivel(false);
          abrirPoliticaPrivacidade();
        }}
        onDeleteAccount={() => {
          setModalPrivacidadeVisivel(false);
          setTimeout(() => deleteAccount.openDeleteModal(), 400);
        }}
      />

      <FeedbackModal
        visible={deleteAccount.showDeleteModal}
        variant="danger"
        title="Excluir sua conta?"
        message="Essa ação é permanente. Sua conta de login, perfil, fotos e arquivos, treinos, avaliações físicas, anamneses e mensagens serão apagados definitivamente. Só registros financeiros, comprovantes de consentimento e avaliações públicas ficam guardados sem qualquer identificação, por obrigação legal."
        confirmText="EXCLUIR CONTA"
        cancelText="Cancelar"
        loading={deleteAccount.deletingAccount}
        onConfirm={() => deleteAccount.confirmDeleteAccount(navigation)}
        onCancel={deleteAccount.closeDeleteModal}
      />
      <FeedbackModal
        visible={deleteAccount.showError}
        variant="danger"
        title="Erro ao excluir conta"
        message={deleteAccount.errorMessage || "Ocorreu um erro inesperado."}
        confirmText="Entendi"
        onConfirm={deleteAccount.closeError}
      />
      <FeedbackModal
        visible={feedback.visible}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        confirmText={feedback.confirmText || "Entendi"}
        cancelText={feedback.cancelText}
        onConfirm={feedback.onConfirm || closeFeedback}
        onCancel={feedback.onCancel}
      />
    </View>
  );
}

const ps = StyleSheet.create({
  wrapper: { marginTop: verticalScale(26) },
  sectionLabel: {
    color: "#71717A",
    fontSize: moderateScale(10.5),
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: verticalScale(10),
    marginLeft: scale(4),
  },
  card: {
    backgroundColor: "#0A0A0F",
    borderRadius: moderateScale(18),
    borderWidth: 1,
    borderColor: "#1B1B26",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: verticalScale(14),
    paddingHorizontal: scale(15),
    gap: scale(12),
  },
  rowTextWrap: { flex: 1, minWidth: 0 },
  rowTitle: { color: "#E4E4E7", fontSize: moderateScale(13.5), fontWeight: "700" },
  rowSub: { color: "#71717A", fontSize: moderateScale(11), marginTop: 2 },
  divider: { height: 1, backgroundColor: "#171722", marginHorizontal: scale(15) },
});
