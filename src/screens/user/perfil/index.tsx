import { useEffect, useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import {
  AlunoOnboardingSnapshot,
  hasDadosBasicosAluno,
  hasPreferenciasMatchAluno,
} from "../../onboarding/aluno-setup/aluno-onboarding-routing";
import { useDeleteAccount } from "../../../hooks/use-delete-account";
import { supabase } from "../../../services/supabase";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { AdminPlanSwitcher } from "../../../components/dev/admin-plan-switcher";
import { PrivacyModal } from "./modal";
import {
  buscarMeusConsentimentosLGPD,
  buscarPersonalsComAcesso,
  CompartilhamentoPersonal,
  RegistroConsentimento,
  revogarConsentimentoSaudeLGPD,
} from "../../../services/lgpd/lgpd-service";
import { theme } from "../../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";

export function PerfilAluno({ navigation }: any) {
  const ent = useEntitlements();
  const deleteAccount = useDeleteAccount();
  const [saindo, setSaindo] = useState(false);
  const [modalSairVisivel, setModalSairVisivel] = useState(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [nomeAluno, setNomeAluno] = useState("");
  const [temPersonal, setTemPersonal] = useState(false);
  const [modoUso, setModoUso] = useState<string>("indefinido");
  const [dadosOnboarding, setDadosOnboarding] = useState<AlunoOnboardingSnapshot | null>(null);

  const [modalPrivacidadeVisivel, setModalPrivacidadeVisivel] = useState(false);
  const [carregandoPrivacidade, setCarregandoPrivacidade] = useState(false);
  const [revogandoSaude, setRevogandoSaude] = useState(false);
  const [consentimentoSaudeAtivo, setConsentimentoSaudeAtivo] = useState(false);
  const [consentimentos, setConsentimentos] = useState<RegistroConsentimento[]>([]);
  const [personalsComAcesso, setPersonalsComAcesso] = useState<CompartilhamentoPersonal[]>([]);

  const [feedback, setFeedback] = useState<{ visible: boolean; variant: any; title: string; message: string; confirmText?: string; cancelText?: string; onConfirm?: () => void; onCancel?: () => void }>({ visible: false, variant: "warning", title: "", message: "" });
  const closeFeedback = () => setFeedback((p) => ({ ...p, visible: false }));
  const showFeedback = (variant: any, title: string, message: string) => setFeedback({ visible: true, variant, title, message });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [resUser, resConexao] = await Promise.all([
        supabase
          .from("usuarios")
          .select("nome, cidade, telefone, foto_url, preferencias, modo_uso, setup_completo")
          .eq("id", user.id)
          .single(),
        supabase.from("conexoes").select("id").eq("usuario_id", user.id).eq("status", "aluno_ativo").maybeSingle(),
      ]);
      if (resUser.data) setDadosOnboarding(resUser.data);
      if (resUser.data?.foto_url) setFotoUri(resUser.data.foto_url);
      if (resUser.data?.nome) setNomeAluno(resUser.data.nome);
      if (resUser.data?.modo_uso) setModoUso(resUser.data.modo_uso);
      if (resConexao.data) setTemPersonal(true);
      const prefs = resUser.data?.preferencias || {};
      const temSaude = Array.isArray(prefs.limitacoes) && prefs.limitacoes.some((l: string) => !["nenhuma", "nao_informar"].includes(l));
      setConsentimentoSaudeAtivo(Boolean(prefs.consentimento_saude || temSaude));
    })();
  }, []);

  const confirmarLogout = async () => {
    setSaindo(true);
    try {
      await supabase.auth.signOut();
      setModalSairVisivel(false);
      navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
    } finally {
      setSaindo(false);
    }
  };

  const abrirPrivacidade = async () => {
    setModalPrivacidadeVisivel(true);
    setCarregandoPrivacidade(true);
    try {
      const [listaConsent, listaCompartilhamento] = await Promise.all([buscarMeusConsentimentosLGPD(), buscarPersonalsComAcesso()]);
      setConsentimentos(listaConsent);
      setPersonalsComAcesso(listaCompartilhamento);
      const ultimoSaude = listaConsent.find((c) => c.tipo_consentimento === "dados_saude_match");
      if (ultimoSaude) setConsentimentoSaudeAtivo(Boolean(ultimoSaude.concedido && !ultimoSaude.revogado_em));
    } catch (err) {
      console.log("Erro ao carregar privacidade:", err);
    } finally {
      setCarregandoPrivacidade(false);
    }
  };

  const confirmarRevogarSaude = () => {
    setFeedback({
      visible: true, variant: "danger",
      title: "Revogar dados de saúde?",
      message: "Seus dados de lesões, gestação e condições clínicas serão removidos das preferências de Match imediatamente.",
      confirmText: "REVOGAR E APAGAR", cancelText: "CANCELAR",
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

  const alternarModo = async () => {
    const novoModo = modoUso === "autonomo" ? "match" : "autonomo";
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error } = await supabase.from("usuarios").update({ modo_uso: novoModo }).eq("id", user.id);
      if (error) throw error;
      setModoUso(novoModo);
      if (novoModo === "autonomo") {
        navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { modoAutonomo: true } }] });
      } else if (!hasDadosBasicosAluno(dadosOnboarding)) {
        navigation.reset({ index: 0, routes: [{ name: "AlunoSetup", params: { etapa: "basico" } }] });
      } else if (!hasPreferenciasMatchAluno(dadosOnboarding)) {
        navigation.reset({ index: 0, routes: [{ name: "AlunoSetup", params: { etapa: "match" } }] });
      } else {
        navigation.reset({ index: 0, routes: [{ name: "UsuarioTabs" }] });
      }
    } catch (err) {
      showFeedback("danger", "Erro", "Não foi possível alternar o modo agora.");
    }
  };

  const abrirRaioX = () => {
    if (temPersonal) {
      showFeedback("warning", "Contrato Ativo", "Suas preferências de Match ficam protegidas enquanto você tiver um contrato ativo.");
      return;
    }
    navigation.navigate("RaioXTreino");
  };

  const menuItems = [
    {
      icon: "pencil-outline" as const,
      label: "Editar Perfil",
      sub: "Foto, dados pessoais, biometria e localização",
      onPress: () => navigation.navigate("EditarPerfilAluno"),
      color: "#FF6B00",
      bg: "rgba(255, 107, 0, 0.14)",
      border: "rgba(255, 107, 0, 0.35)",
    },
    ...(!temPersonal
      ? [
          {
            icon: (modoUso === "autonomo" ? "people-outline" : "barbell-outline") as any,
            label: modoUso === "autonomo" ? "Buscar Personal" : "Treinar Sozinho",
            sub: modoUso === "autonomo" ? "Encontre um treinador com Match Inteligente" : "Treine por conta própria, sem vínculo",
            onPress: alternarModo,
            color: modoUso === "autonomo" ? "#FF6B00" : "#00E676",
            bg: modoUso === "autonomo" ? "rgba(255, 107, 0, 0.14)" : "rgba(0, 230, 118, 0.14)",
            border: modoUso === "autonomo" ? "rgba(255, 107, 0, 0.35)" : "rgba(0, 230, 118, 0.35)",
          },
        ]
      : []),
    {
      icon: "card-outline" as const,
      label: "Planos",
      sub: `Plano atual: ${ent.planName || "Grátis"}`,
      onPress: () => navigation.navigate("PlanosScreen", { foco: "planos", origem: "perfil_aluno" }),
      color: "#FF6B00",
      bg: "rgba(255, 107, 0, 0.14)",
      border: "rgba(255, 107, 0, 0.35)",
    },
    {
      icon: "analytics" as const,
      label: "Meu Raio-X de Treino",
      sub: temPersonal ? "Preferências blindadas (Contrato Ativo)" : "Objetivos, logística e preferências do Match",
      onPress: abrirRaioX,
      color: "#FF6B00",
      bg: "rgba(255, 107, 0, 0.14)",
      border: "rgba(255, 107, 0, 0.35)",
    },
    {
      icon: "shield-checkmark-outline" as const,
      label: "Privacidade de Dados (LGPD)",
      sub: "Gerencie consentimentos e veja quem acessa seus dados",
      onPress: abrirPrivacidade,
      color: "#00E676",
      bg: "rgba(0, 230, 118, 0.14)",
      border: "rgba(0, 230, 118, 0.35)",
    },
    {
      icon: "document-text-outline" as const,
      label: "Termos de Uso e Privacidade",
      sub: "Consulte seus direitos como titular",
      onPress: () => navigation.navigate("TermosDeUso", { somenteLeitura: true, origem: "PerfilAluno" }),
      color: "#00E676",
      bg: "rgba(0, 230, 118, 0.14)",
      border: "rgba(0, 230, 118, 0.35)",
    },
    {
      icon: "trash-outline" as const,
      label: "Excluir Minha Conta",
      sub: "Ação permanente e irreversível",
      onPress: deleteAccount.openDeleteModal,
      color: "#FF3B30",
      bg: "rgba(255, 59, 48, 0.14)",
      border: "rgba(255, 59, 48, 0.25)",
    },
  ];

  return (
    <View style={s.container}>
      <StatusBar style="light" />

      <View style={s.glowTopLeft} />
      <View style={s.glowBottomRight} />

      <BlurView intensity={80} tint="dark" style={s.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity style={s.btnVoltar} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={24} color="#FFF" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: scale(40) }} />
        )}
        <Text style={s.headerTitle}>MEU PERFIL</Text>
        <View style={{ width: scale(40) }} />
      </BlurView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.avatarSection}>
          <View style={s.avatarRing}>
            {fotoUri ? (
              <Image source={{ uri: fotoUri }} style={s.avatar} />
            ) : (
              <View style={s.avatarFallback}>
                <Ionicons name="person" size={moderateScale(36)} color="#A1A1AA" />
              </View>
            )}
          </View>
          {nomeAluno ? <Text style={s.nomeText}>{nomeAluno}</Text> : null}
          <Text style={s.planBadgeText}>{ent.planName || "Grátis"}</Text>
        </View>

        {menuItems.map((item, i) => (
          <TouchableOpacity key={i} style={[s.menuCard, { borderColor: item.border }]} activeOpacity={0.8} onPress={item.onPress}>
            <View style={[s.menuIcon, { backgroundColor: item.bg }]}>
              <Ionicons name={item.icon} size={moderateScale(22)} color={item.color} />
            </View>
            <View style={s.menuText}>
              <Text style={s.menuLabel}>{item.label}</Text>
              <Text style={s.menuSub}>{item.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={moderateScale(16)} color="#71717A" />
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={s.logoutBtn} activeOpacity={0.8} onPress={() => setModalSairVisivel(true)}>
          <Ionicons name="log-out-outline" size={moderateScale(20)} color="#FF3B30" />
          <Text style={s.logoutText}>Sair da Conta</Text>
        </TouchableOpacity>

        <AdminPlanSwitcher />

        <View style={{ height: verticalScale(40) }} />
      </ScrollView>

      <PrivacyModal
        visible={modalPrivacidadeVisivel}
        onClose={() => setModalPrivacidadeVisivel(false)}
        carregando={carregandoPrivacidade}
        consentimentoSaudeAtivo={consentimentoSaudeAtivo}
        consentimentos={consentimentos}
        personalsComAcesso={personalsComAcesso}
        revogandoSaude={revogandoSaude}
        onRevogarSaude={confirmarRevogarSaude}
        onAbrirTermos={() => { setModalPrivacidadeVisivel(false); navigation.navigate("TermosDeUso", { somenteLeitura: true, origem: "PerfilAluno" }); }}
        onDeleteAccount={() => { setModalPrivacidadeVisivel(false); setTimeout(() => deleteAccount.openDeleteModal(), 400); }}
      />

      <FeedbackModal
        visible={deleteAccount.showDeleteModal}
        variant="danger"
        title="Excluir sua conta?"
        message="Essa ação é permanente. Todos os seus treinos, avaliações e dados do perfil serão apagados e não poderão ser recuperados."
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
        visible={modalSairVisivel}
        variant="danger"
        title="Sair da sua conta?"
        message="Você precisará fazer login novamente para acompanhar seus treinos e matches."
        confirmText="SAIR"
        cancelText="Cancelar"
        loading={saindo}
        onConfirm={confirmarLogout}
        onCancel={() => setModalSairVisivel(false)}
      />
      <FeedbackModal
        visible={feedback.visible}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        confirmText={feedback.confirmText || "ENTENDI"}
        cancelText={feedback.cancelText}
        onConfirm={feedback.onConfirm || closeFeedback}
        onCancel={feedback.onCancel}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020202" },
  glowTopLeft: {
    position: "absolute",
    top: verticalScale(-90),
    left: scale(-90),
    width: scale(280),
    height: scale(280),
    borderRadius: scale(140),
    backgroundColor: theme.colors.primary,
    opacity: 0.1,
  },
  glowBottomRight: {
    position: "absolute",
    bottom: verticalScale(-100),
    right: scale(-90),
    width: scale(280),
    height: scale(280),
    borderRadius: scale(140),
    backgroundColor: theme.colors.primary,
    opacity: 0.06,
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Platform.OS === "ios" ? verticalScale(52) : verticalScale(38),
    paddingBottom: verticalScale(14),
    paddingHorizontal: scale(18),
    borderBottomWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  btnVoltar: {
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(12),
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  headerTitle: {
    color: theme.colors.primary,
    fontSize: moderateScale(13),
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  scroll: {
    paddingHorizontal: scale(18),
    paddingTop: Platform.OS === "ios" ? verticalScale(116) : verticalScale(102),
    paddingBottom: verticalScale(50),
  },
  avatarSection: { alignItems: "center", marginBottom: verticalScale(28) },
  avatarRing: {
    width: scale(88),
    height: scale(88),
    borderRadius: scale(44),
    borderWidth: 2,
    borderColor: "#FF6B00",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(10),
  },
  avatar: { width: scale(80), height: scale(80), borderRadius: scale(40) },
  avatarFallback: {
    width: scale(80),
    height: scale(80),
    borderRadius: scale(40),
    backgroundColor: "#14141D",
    justifyContent: "center",
    alignItems: "center",
  },
  nomeText: { fontFamily: "DMSans_700Bold", fontSize: moderateScale(18), color: "#FFF", marginBottom: verticalScale(2) },
  planBadgeText: { fontFamily: "DMSans_600SemiBold", fontSize: moderateScale(12), color: "#FF6B00", letterSpacing: 0.5 },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0A0A0F",
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "#1E1E2B",
    padding: moderateScale(16),
    marginBottom: verticalScale(10),
  },
  menuIcon: {
    width: moderateScale(42),
    height: moderateScale(42),
    borderRadius: moderateScale(12),
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(12),
  },
  menuText: { flex: 1 },
  menuLabel: { fontFamily: "DMSans_600SemiBold", fontSize: moderateScale(14), color: "#FFF" },
  menuSub: { fontFamily: "DMSans_400Regular", fontSize: moderateScale(11.5), color: "#71717A", marginTop: 2 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(8),
    marginTop: verticalScale(16),
    paddingVertical: moderateScale(14),
    backgroundColor: "rgba(255, 59, 48, 0.08)",
    borderRadius: moderateScale(12),
    borderWidth: 1,
    borderColor: "rgba(255, 59, 48, 0.25)",
  },
  logoutText: { fontFamily: "DMSans_700Bold", fontSize: moderateScale(14), color: "#FF3B30" },
});
