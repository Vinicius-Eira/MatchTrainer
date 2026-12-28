import { useEffect, useState } from "react";
import { Image, ScrollView, Switch, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { AdminPlanSwitcher } from "../../../components/dev/admin-plan-switcher";
import { Botao } from "../../../components/ui/botao";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal, type FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { Text } from "../../../components/ui/text";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { supabase } from "../../../services/supabase";
import { usePreferenciasTreino } from "../../../services/treino/preferencias-treino";
import { tokens } from "../../../theme/tokens";
import { moderateScale, scale, useTabBarClearance } from "../../../utils/responsive";
import {
  AlunoOnboardingSnapshot,
  hasDadosBasicosAluno,
  hasPreferenciasMatchAluno,
} from "../../onboarding/aluno-setup/aluno-onboarding-routing";
import { perfilStyles as s } from "./perfil-styles";
import { sairDaConta } from "../../../services/auth/sair-da-conta";

export function PerfilAluno({ navigation, route }: any) {
  const emAba = Boolean(route?.params?.emAba);
  const tabClearance = useTabBarClearance(emAba);
  const ent = useEntitlements();
  const manterTelaAcesa = usePreferenciasTreino((p) => p.manterTelaAcesa);
  const definirManterTelaAcesa = usePreferenciasTreino((p) => p.definirManterTelaAcesa);
  const [saindo, setSaindo] = useState(false);
  const [modalSairVisivel, setModalSairVisivel] = useState(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [nomeAluno, setNomeAluno] = useState("");
  const [temPersonal, setTemPersonal] = useState(false);
  const [modoUso, setModoUso] = useState<string>("indefinido");
  const [dadosOnboarding, setDadosOnboarding] = useState<AlunoOnboardingSnapshot | null>(null);

  const [feedback, setFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: "info", title: "", message: "" });

  const closeFeedback = () => setFeedback((p) => ({ ...p, visible: false }));
  const showFeedback = (variant: FeedbackModalVariant, title: string, message: string) =>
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
    })();
  }, []);

  const confirmarLogout = async () => {
    setSaindo(true);
    try {
      await sairDaConta();
      setModalSairVisivel(false);
      navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
    } finally {
      setSaindo(false);
    }
  };

  const alternarModo = async () => {
    if (temPersonal) {
      showFeedback(
        "info",
        "Acompanhamento Ativo",
        "Você já possui um personal trainer vinculado. Para alterar o modo de treino, finalize a parceria no painel principal."
      );
      return;
    }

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
      showFeedback("danger", "Erro", "Não foi possível alterar o modo de treino agora.");
    }
  };

  const isAutonomo = modoUso === "autonomo";

  const menuItems = [
    {
      icon: "person-outline" as const,
      label: "Editar Perfil",
      sub: "Dados pessoais, foto, privacidade e conta",
      onPress: () => navigation.navigate("EditarPerfilAluno"),
      color: "#FF6B00",
      bg: "rgba(255, 107, 0, 0.14)",
      border: "rgba(255, 107, 0, 0.35)",
    },
    {
      icon: "card-outline" as const,
      label: "Meu Plano",
      sub: `Plano atual: ${ent.planName || "Grátis"}`,
      onPress: () => navigation.navigate("PlanosScreen", { foco: "planos", origem: "perfil_aluno" }),
      color: "#FF6B00",
      bg: "rgba(255, 107, 0, 0.14)",
      border: "rgba(255, 107, 0, 0.35)",
    },
    {
      icon: (temPersonal ? "shield-checkmark-outline" : isAutonomo ? "people-outline" : "barbell-outline") as any,
      label: temPersonal ? "Acompanhamento" : "Modo de Treino",
      sub: temPersonal
        ? "Personal vinculado • Contrato ativo"
        : isAutonomo
          ? "Treinando sozinho • Encontrar personal"
          : "Buscando personal • Treinar sozinho",
      onPress: alternarModo,
      color: temPersonal || !isAutonomo ? "#00E676" : "#FF6B00",
      bg: temPersonal || !isAutonomo ? "rgba(0, 230, 118, 0.14)" : "rgba(255, 107, 0, 0.14)",
      border: temPersonal || !isAutonomo ? "rgba(0, 230, 118, 0.35)" : "rgba(255, 107, 0, 0.35)",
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
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={s.headerTitle}>MEU PERFIL</Text>
        <View style={{ width: scale(40) }} />
      </BlurView>

      <ScrollView
        contentContainerStyle={[
          s.scroll,
          { flexGrow: 1 },
          emAba && { paddingBottom: tabClearance.contentPaddingBottom },
        ]}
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

        <View style={s.menuList}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={[s.menuCard, { borderColor: item.border }]}
              activeOpacity={0.8}
              onPress={item.onPress}
            >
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

          <View style={[s.menuCard, { borderColor: tokens.borders.accent }]}>
            <View style={[s.menuIcon, { backgroundColor: tokens.brand.primarySoft }]}>
              <Ionicons name="sunny-outline" size={moderateScale(22)} color={tokens.brand.primary} />
            </View>
            <View style={s.menuText}>
              <Text style={s.menuLabel}>Manter tela acesa no treino</Text>
              <Text style={s.menuSub}>A tela não apaga enquanto a sessão estiver aberta</Text>
            </View>
            <Switch
              value={manterTelaAcesa}
              onValueChange={definirManterTelaAcesa}
              trackColor={{ false: tokens.surfaces.surface3, true: tokens.brand.primaryBorder }}
              thumbColor={manterTelaAcesa ? tokens.brand.primary : tokens.text.muted}
              accessibilityLabel="Manter tela acesa no treino"
            />
          </View>
        </View>

        <Botao
          title="Sair da Conta"
          variant="danger"
          onPress={() => setModalSairVisivel(true)}
          iconLeft={<Ionicons name="log-out-outline" size={moderateScale(18)} color="#FF453A" />}
          style={s.logoutWrap}
        />

        <AdminPlanSwitcher />
      </ScrollView>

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
        confirmText="ENTENDI"
        onConfirm={closeFeedback}
      />
    </View>
  );
}
