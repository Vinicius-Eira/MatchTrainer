import { useEffect, useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../components/ui/text";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { FeedbackModal } from "../../../components/ui/feedback-modal";
import { useDeleteAccount } from "../../../hooks/use-delete-account";
import { supabase } from "../../../services/supabase";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { usePlanAccent } from "../../../theme/plan-accent";
import { theme } from "../../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";

export function PersonalPerfil({ navigation }: any) {
  const ent = useEntitlements();
  const accent = usePlanAccent();
  const deleteAccount = useDeleteAccount();
  const [saindo, setSaindo] = useState(false);
  const [modalSairVisivel, setModalSairVisivel] = useState(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [nomePersonal, setNomePersonal] = useState("");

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
      onPress: () => navigation.navigate("TermosDeUso", { somenteLeitura: true, origem: "PersonalPerfil" }),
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
        <TouchableOpacity style={s.btnVoltar} onPress={() => navigation.goBack()} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={[s.headerTitle, { color: accent.primary }]}>MEU PERFIL</Text>
        <View style={{ width: scale(40) }} />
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
              <Ionicons name="sparkles" size={moderateScale(12)} color={accent.primaryStrong} />
              <Text style={[s.eliteBadgePillText, { color: accent.primaryStrong }]}>ELITE</Text>
            </View>
          ) : (
            <Text style={s.planBadgeText}>{ent.planName || "Grátis"}</Text>
          )}
        </View>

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
        message="Essa ação é permanente. Todos os seus dados serão apagados e não poderão ser recuperados."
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
