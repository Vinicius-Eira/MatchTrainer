import { abrirDocumentoLegal } from "../../../services/legal/links-legais";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { BrandLogo } from "../../../components/ui/brand-logo";
import { Text } from "../../../components/ui/text";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { FeedbackModal, type FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { WelcomeEliteModal } from "../../../components/planos/welcome-elite-modal";
import { useDeleteAccount } from "../../../hooks/use-delete-account";
import {
  getActiveAppIcon,
  isAlternateAppIconSupported,
  setEliteAppIcon,
} from "../../../services/app-icon";
import { supabase } from "../../../services/supabase";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { usePlanAccent } from "../../../theme/plan-accent";
import { theme } from "../../../theme/theme";
import {
  BACK_BUTTON_HIT_SLOP,
  BACK_BUTTON_SIZE,
  BACK_ICON_SIZE,
  HEADER_TITLE_SIZE,
  moderateScale,
  scale,
  verticalScale,
  safeTopSpace,
} from "../../../utils/responsive";

export function PersonalPerfil({ navigation }: any) {
  const ent = useEntitlements();
  const accent = usePlanAccent();
  const deleteAccount = useDeleteAccount();
  const [saindo, setSaindo] = useState(false);
  const [modalSairVisivel, setModalSairVisivel] = useState(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [nomePersonal, setNomePersonal] = useState("");
  const [eliteIconAtivo, setEliteIconAtivo] = useState(false);
  const [trocandoIcone, setTrocandoIcone] = useState(false);
  const [confirmarTrocaIcone, setConfirmarTrocaIcone] = useState<boolean | null>(null);
  const [eliteWelcomeVisivel, setEliteWelcomeVisivel] = useState(false);
  const [iconFeedback, setIconFeedback] = useState<{
    visible: boolean;
    variant: FeedbackModalVariant;
    title: string;
    message: string;
  }>({ visible: false, variant: "info", title: "", message: "" });
  const suporteIconeAlternativo = isAlternateAppIconSupported();

  useEffect(() => {
    let mounted = true;
    getActiveAppIcon()
      .then((variant) => {
        if (mounted) setEliteIconAtivo(variant === "elite");
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [accent.isElite]);

  const executarTrocaIconeElite = async (ativar: boolean) => {
    if (!accent.isElite || trocandoIcone) return;
    setTrocandoIcone(true);
    try {
      const resultado = await setEliteAppIcon(ativar);
      if (!resultado.supported) {
        setIconFeedback({
          visible: true,
          variant: "info",
          title: "Disponível na build nativa",
          message:
            "A troca do ícone do aplicativo funciona no APK/iOS instalado via EAS Build. No Expo Go o sistema mantém o ícone padrão.",
        });
        return;
      }
      if (!resultado.ok) {
        setIconFeedback({
          visible: true,
          variant: "warning",
          title: "Não foi possível trocar o ícone",
          message: "Tente novamente em alguns instantes.",
        });
        return;
      }
      setEliteIconAtivo(resultado.activeIcon === "elite");
      setIconFeedback({
        visible: true,
        variant: "success",
        title: resultado.activeIcon === "elite" ? "Ícone Elite ativado" : "Ícone padrão restaurado",
        message:
          resultado.activeIcon === "elite"
            ? "O ícone roxo exclusivo do Personal Elite foi aplicado na sua tela inicial."
            : "O ícone laranja padrão do MatchTrainer foi restaurado na sua tela inicial.",
      });
    } finally {
      setTrocandoIcone(false);
    }
  };

  const handleAlternarIconeElite = (ativar: boolean) => {
    if (!accent.isElite || trocandoIcone || ativar === eliteIconAtivo) return;
    if (suporteIconeAlternativo && Platform.OS === "android") {
      setConfirmarTrocaIcone(ativar);
      return;
    }
    void executarTrocaIconeElite(ativar);
  };

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("personals").select("foto_url, nome").eq("id", user.id).maybeSingle();
      if (data?.foto_url) setFotoUri(data.foto_url);
      if (data?.nome) setNomePersonal(data.nome);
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

  const menuItems = [
    {
      icon: "pencil-outline" as const,
      label: "Editar Perfil e Vitrine",
      sub: "Foto, CREF, serviços, horários e valores",
      onPress: () => navigation.navigate("PersonalSetup"),
      color: accent.primary,
      bg: accent.soft,
      border: accent.border,
    },
    {
      icon: "card-outline" as const,
      label: "Planos",
      sub: `Plano atual: ${ent.planName || "Grátis"}`,
      onPress: () => navigation.navigate("PlanosScreen"),
      color: accent.primary,
      bg: accent.soft,
      border: accent.border,
    },
    {
      icon: "document-text-outline" as const,
      label: "Termos de Uso e Privacidade",
      sub: "Consulte seus direitos como titular (LGPD)",
      onPress: () => abrirDocumentoLegal("termos", navigation, "PersonalPerfil"),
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

      <View style={[s.glowTopLeft, { backgroundColor: accent.primary }]} />
      <View style={[s.glowBottomRight, { backgroundColor: accent.primary }]} />

      <BlurView intensity={80} tint="dark" style={s.header}>
        <TouchableOpacity
          style={s.btnVoltar}
          onPress={() => navigation.goBack()}
          activeOpacity={0.75}
          hitSlop={BACK_BUTTON_HIT_SLOP}
        >
          <Ionicons name="chevron-back" size={BACK_ICON_SIZE} color="#FFF" />
        </TouchableOpacity>
        <Text style={[s.headerTitle, { color: accent.primary }]} numberOfLines={1} adjustsFontSizeToFit>
          MEU PERFIL
        </Text>
        <View style={{ width: BACK_BUTTON_SIZE }} />
      </BlurView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.avatarSection}>
          <View style={[s.avatarRing, { borderColor: accent.primary }]}>
            {fotoUri ? (
              <Image source={{ uri: fotoUri }} style={s.avatar} />
            ) : (
              <View style={s.avatarFallback}>
                <Ionicons name="person" size={moderateScale(36)} color="#A1A1AA" />
              </View>
            )}
          </View>
          {nomePersonal ? <Text style={s.nomeText}>{nomePersonal}</Text> : null}
          {accent.isElite ? (
            <View
              style={[
                s.eliteBadgePill,
                { backgroundColor: accent.soft, borderColor: accent.border },
              ]}
            >
              <Ionicons name="diamond" size={moderateScale(12)} color={accent.primaryStrong} />
              <Text style={[s.eliteBadgePillText, { color: accent.primaryStrong }]}>ELITE</Text>
            </View>
          ) : (
            <Text style={s.planBadgeText}>{ent.planName || "Grátis"}</Text>
          )}
        </View>

        {accent.isElite ? (
          <View style={[s.eliteIconCard, { borderColor: accent.border }]}>
            <View style={[s.eliteIconPreview, { backgroundColor: "#0B0B0D", borderColor: accent.border }]}>
              <BrandLogo size={moderateScale(34)} tierOverride={eliteIconAtivo ? "elite" : "free"} />
            </View>
            <View style={s.menuText}>
              <View style={s.eliteIconTitleRow}>
                <Text style={s.menuLabel}>Ícone do App Elite</Text>
                <View style={[s.eliteMiniTag, { backgroundColor: accent.soft, borderColor: accent.border }]}>
                  <Text style={[s.eliteMiniTagText, { color: accent.primaryStrong }]}>ELITE</Text>
                </View>
              </View>
              <Text style={s.menuSub}>
                {!suporteIconeAlternativo
                  ? "Ative o ícone roxo exclusivo na build nativa (APK/iOS)"
                  : eliteIconAtivo
                    ? "Ícone roxo Elite ativo. Desative para voltar ao laranja."
                    : "Troque o ícone da tela inicial para a versão roxa Elite."}
              </Text>
            </View>
            {trocandoIcone ? (
              <ActivityIndicator size="small" color={accent.primary} />
            ) : (
              <Switch
                value={eliteIconAtivo}
                onValueChange={handleAlternarIconeElite}
                trackColor={{ false: "#27272A", true: accent.primary }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#27272A"
              />
            )}
          </View>
        ) : null}

        {accent.isElite ? (
          <TouchableOpacity
            style={[s.eliteBenefitsBtn, { borderColor: accent.border }]}
            activeOpacity={0.82}
            onPress={() => setEliteWelcomeVisivel(true)}
          >
            <Ionicons name="diamond-outline" size={moderateScale(16)} color={accent.primaryStrong} />
            <Text
              style={[s.eliteBenefitsBtnText, { color: accent.primaryStrong }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              Ver benefícios Elite
            </Text>
            <Ionicons name="chevron-forward" size={moderateScale(15)} color={accent.primaryStrong} />
          </TouchableOpacity>
        ) : null}

        {menuItems.map((item, i) => (
          <TouchableOpacity
            key={i}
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

        <TouchableOpacity style={s.logoutBtn} activeOpacity={0.8} onPress={() => setModalSairVisivel(true)}>
          <Ionicons name="log-out-outline" size={moderateScale(20)} color="#FF3B30" />
          <Text style={s.logoutText}>Sair da Conta</Text>
        </TouchableOpacity>

        <View style={{ height: verticalScale(40) }} />
      </ScrollView>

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
        visible={modalSairVisivel}
        variant="danger"
        title="Sair da sua conta?"
        message="Você precisará fazer login novamente para acessar o app."
        confirmText="SAIR"
        cancelText="Cancelar"
        loading={saindo}
        onConfirm={confirmarLogout}
        onCancel={() => setModalSairVisivel(false)}
      />
      <FeedbackModal
        visible={confirmarTrocaIcone !== null}
        variant="info"
        title={confirmarTrocaIcone ? "Ativar ícone Elite?" : "Restaurar ícone padrão?"}
        message="No Android, o sistema reinicia o aplicativo por alguns segundos para atualizar o ícone na tela inicial. Isso é normal e não indica erro no app."
        confirmText={confirmarTrocaIcone ? "Ativar ícone" : "Restaurar ícone"}
        cancelText="Cancelar"
        onConfirm={() => {
          const destino = confirmarTrocaIcone;
          setConfirmarTrocaIcone(null);
          if (destino !== null) {
            void executarTrocaIconeElite(destino);
          }
        }}
        onCancel={() => setConfirmarTrocaIcone(null)}
      />
      <FeedbackModal
        visible={iconFeedback.visible}
        variant={iconFeedback.variant}
        title={iconFeedback.title}
        message={iconFeedback.message}
        confirmText="Entendi"
        onConfirm={() => setIconFeedback((prev) => ({ ...prev, visible: false }))}
      />
      <WelcomeEliteModal
        visible={eliteWelcomeVisivel}
        onClose={() => setEliteWelcomeVisivel(false)}
        onOpenEliteIcon={() => setEliteWelcomeVisivel(false)}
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
    paddingTop: safeTopSpace(Platform.OS === "ios" ? verticalScale(52) : verticalScale(38)),
    paddingBottom: verticalScale(14),
    paddingHorizontal: scale(18),
    borderBottomWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  btnVoltar: {
    width: BACK_BUTTON_SIZE,
    height: BACK_BUTTON_SIZE,
    borderRadius: moderateScale(11),
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    color: theme.colors.primary,
    fontSize: Math.min(HEADER_TITLE_SIZE, moderateScale(15)),
    fontWeight: "900",
    letterSpacing: 1.4,
    paddingHorizontal: scale(8),
  },
  scroll: {
    paddingHorizontal: scale(18),
    paddingTop: safeTopSpace(Platform.OS === "ios" ? verticalScale(116) : verticalScale(102)),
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
  planBadgeText: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: moderateScale(12),
    color: "#FF6B00",
    letterSpacing: 0.5,
  },
  eliteBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(5),
    marginTop: verticalScale(4),
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(4),
    borderRadius: moderateScale(999),
    borderWidth: 1,
  },
  eliteBadgePillText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(11),
    letterSpacing: 1.2,
  },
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
  eliteIconCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#110E1A",
    borderRadius: moderateScale(14),
    borderWidth: 1,
    padding: moderateScale(14),
    marginBottom: verticalScale(12),
    gap: scale(10),
  },
  eliteIconPreview: {
    width: moderateScale(46),
    height: moderateScale(46),
    borderRadius: moderateScale(12),
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  eliteIconTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: scale(6),
  },
  eliteMiniTag: {
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: moderateScale(999),
    borderWidth: 1,
  },
  eliteMiniTagText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(9),
    letterSpacing: 0.8,
  },
  eliteBenefitsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(8),
    backgroundColor: "transparent",
    borderRadius: moderateScale(12),
    borderWidth: 1.4,
    minHeight: verticalScale(42),
    paddingHorizontal: scale(14),
    marginBottom: verticalScale(12),
    overflow: "hidden",
    shadowOpacity: 0,
    elevation: 0,
  },
  eliteBenefitsBtnText: {
    fontFamily: "DMSans_700Bold",
    fontSize: moderateScale(13),
    flexShrink: 1,
  },
  menuIcon: {
    width: moderateScale(42),
    height: moderateScale(42),
    borderRadius: moderateScale(12),
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(12),
  },
  menuText: { flex: 1, minWidth: 0 },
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
