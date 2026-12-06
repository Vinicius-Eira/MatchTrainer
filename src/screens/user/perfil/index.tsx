import { useEffect, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { AdminPlanSwitcher } from "../../../components/dev/admin-plan-switcher";
import { Botao } from "../../../components/ui/botao";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { FLOATING_TAB_BAR_PADDING } from "../../../components/ui/floating-tab-bar";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { useDeleteAccount } from "../../../hooks/use-delete-account";
import {
  buscarMeusConsentimentosLGPD,
  buscarPersonalsComAcesso,
  CompartilhamentoPersonal,
  RegistroConsentimento,
  revogarConsentimentoSaudeLGPD,
} from "../../../services/lgpd/lgpd-service";
import { supabase } from "../../../services/supabase";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";
import {
  AlunoOnboardingSnapshot,
  hasDadosBasicosAluno,
  hasPreferenciasMatchAluno,
} from "../../onboarding/aluno-setup/aluno-onboarding-routing";
import { PrivacyModal } from "./modal";
import { perfilStyles as s } from "./perfil-styles";

export function PerfilAluno({ navigation, route }: any) {
  const emAba = Boolean(route?.params?.emAba);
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

  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: any;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({ visible: false, variant: "warning", title: "", message: "" });
  const closeFeedback = () => setFeedback((p) => ({ ...p, visible: false }));
  const showFeedback = (variant: any, title: string, message: string) =>
    setFeedback({ visible: true, variant, title, message });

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
      const temSaude =
        Array.isArray(prefs.limitacoes) &&
        prefs.limitacoes.some((l: string) => !["nenhuma", "nao_informar"].includes(l));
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
      const [listaConsent, listaCompartilhamento] = await Promise.all([
        buscarMeusConsentimentosLGPD(),
        buscarPersonalsComAcesso(),
      ]);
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
        navigation.navigate("AlunoSetup", { etapa: "basico" });
      } else if (!hasPreferenciasMatchAluno(dadosOnboarding)) {
        navigation.navigate("AlunoSetup", { etapa: "match" });
      } else {
        navigation.reset({ index: 0, routes: [{ name: "UsuarioTabs" }] });
      }
    } catch {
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
        {!emAba && navigation.canGoBack() ? (
          <BotaoVoltar onPress={() => navigation.goBack()} />
        ) : (
          <View style={{ width: scale(40) }} />
        )}
        <Text style={s.headerTitle}>MEU PERFIL</Text>
        <View style={{ width: scale(40) }} />
      </BlurView>

      <ScrollView
        contentContainerStyle={[s.scroll, emAba && { paddingBottom: FLOATING_TAB_BAR_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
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

        <Botao
          title="Sair da Conta"
          variant="danger"
          onPress={() => setModalSairVisivel(true)}
          iconLeft={<Ionicons name="log-out-outline" size={moderateScale(18)} color="#FF453A" />}
          style={s.logoutWrap}
        />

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
