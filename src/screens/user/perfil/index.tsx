import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Switch, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { AdminPlanSwitcher } from "../../../components/dev/admin-plan-switcher";
import { Botao } from "../../../components/ui/botao";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { FeedbackModal, type FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { ProBadge } from "../../../components/ui/pro-badge";
import { SurfaceCard } from "../../../components/ui/surface-card";
import { Text } from "../../../components/ui/text";
import { useEntitlements } from "../../../contexts/entitlements-context";
import { supabase } from "../../../services/supabase";
import { usePreferenciasTreino } from "../../../services/treino/preferencias-treino";
import { useAlunoAccentStore, type AlunoAccentKey } from "../../../store/use-aluno-accent-store";
import { ALUNO_ACCENT_OPTIONS, usePlanAccent } from "../../../theme/plan-accent";
import { tokens } from "../../../theme/tokens";
import { tatil } from "../../../utils/haptics";
import { moderateScale, scale, useResponsive, useTabBarClearance } from "../../../utils/responsive";
import {
  AlunoOnboardingSnapshot,
  hasDadosBasicosAluno,
  hasPreferenciasMatchAluno,
} from "../../onboarding/aluno-setup/aluno-onboarding-routing";
import { perfilStyles as s } from "./perfil-styles";
import { sairDaConta } from "../../../services/auth/sair-da-conta";

export function PerfilAluno({ navigation, route }: any) {
  const emAba = Boolean(route?.params?.emAba);
  const { horizontalPadding, contentMaxWidth, isCompact } = useResponsive();
  const tabClearance = useTabBarClearance(emAba);
  const ent = useEntitlements();
  const accent = usePlanAccent();
  const setAccentKey = useAlunoAccentStore((store) => store.setAccentKey);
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

  const selecionarCor = (key: AlunoAccentKey, proOnly: boolean) => {
    if (proOnly && !accent.canCustomizeAccent) {
      tatil.aviso();
      navigation.navigate("PlanosScreen", { foco: "planos", origem: "cor_app_perfil" });
      return;
    }
    tatil.selecao();
    setAccentKey(key);
  };

  const alternarTelaAtiva = (valor: boolean) => {
    tatil.selecao();
    definirManterTelaAcesa(valor);
  };

  const isAutonomo = modoUso === "autonomo";
  const larguraConteudo = Math.min(contentMaxWidth, 640);

  const menuItems = [
    {
      icon: "person-outline" as const,
      label: "Editar Perfil",
      sub: "Dados pessoais, foto, privacidade e conta",
      onPress: () => navigation.navigate("EditarPerfilAluno"),
      color: accent.primary,
      bg: accent.soft,
      border: accent.border,
    },
    {
      icon: "card-outline" as const,
      label: "Meu Plano",
      sub: `Plano atual: ${ent.planName || "Grátis"}`,
      onPress: () => navigation.navigate("PlanosScreen", { foco: "planos", origem: "perfil_aluno" }),
      color: accent.primary,
      bg: accent.soft,
      border: accent.border,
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
      color: temPersonal || !isAutonomo ? tokens.semantic.sucesso.color : accent.primary,
      bg: temPersonal || !isAutonomo ? tokens.semantic.sucesso.soft : accent.soft,
      border: temPersonal || !isAutonomo ? tokens.semantic.sucesso.border : accent.border,
    },
  ];

  return (
    <View style={s.container}>
      <StatusBar style="light" />
      <View style={[s.glowTopLeft, { backgroundColor: accent.primary }]} />
      <View style={[s.glowBottomRight, { backgroundColor: accent.primary }]} />

      <BlurView intensity={80} tint="dark" style={s.header}>
        {!emAba && navigation.canGoBack() ? (
          <BotaoVoltar onPress={() => navigation.goBack()} />
        ) : (
          <View style={{ width: scale(40) }} />
        )}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          style={[s.headerTitle, { color: accent.primary }]}
        >
          MEU PERFIL
        </Text>
        <View style={{ width: scale(40) }} />
      </BlurView>

      <ScrollView
        contentContainerStyle={[
          s.scroll,
          {
            flexGrow: 1,
            width: "100%",
            maxWidth: larguraConteudo + horizontalPadding * 2,
            alignSelf: "center",
            paddingHorizontal: horizontalPadding,
          },
          emAba && { paddingBottom: tabClearance.contentPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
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
          {nomeAluno ? <Text style={s.nomeText}>{nomeAluno}</Text> : null}
          <Text style={[s.planBadgeText, { color: accent.primary }]}>{ent.planName || "Grátis"}</Text>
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

          <SurfaceCard level={1} style={[s.accentCard, { borderColor: accent.border }]}>
            <View style={s.accentHeaderRow}>
              <View style={[s.menuIcon, { backgroundColor: accent.soft }]}>
                <Ionicons name="color-palette-outline" size={moderateScale(21)} color={accent.primary} />
              </View>
              <View style={s.menuText}>
                <View style={s.accentTitleLine}>
                  <Text style={s.menuLabel} numberOfLines={1}>
                    Cor do App
                  </Text>
                  {!accent.canCustomizeAccent ? <ProBadge tier="pro" compact /> : null}
                </View>
                <Text style={s.menuSub} numberOfLines={2}>
                  {accent.canCustomizeAccent
                    ? "Personalize o destaque do seu MatchTrainer"
                    : "Cores exclusivas liberadas no plano Aluno Pro"}
                </Text>
              </View>
            </View>

            <View style={[s.accentGrid, isCompact && s.accentGridCompact]}>
              {ALUNO_ACCENT_OPTIONS.map((opt) => {
                const selecionada = accent.alunoAccentKey === opt.key;
                const bloqueada = opt.proOnly && !accent.canCustomizeAccent;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => selecionarCor(opt.key, opt.proOnly)}
                    accessibilityRole="button"
                    accessibilityLabel={`${opt.label}${bloqueada ? " (exclusivo Pro)" : selecionada ? " (selecionada)" : ""}`}
                    accessibilityState={{ selected: selecionada }}
                    style={({ pressed }) => [
                      s.accentOption,
                      selecionada && {
                        borderColor: opt.hex,
                        backgroundColor: "rgba(255, 255, 255, 0.05)",
                      },
                      bloqueada && s.accentOptionLocked,
                      pressed && s.accentOptionPressed,
                    ]}
                  >
                    <View
                      style={[
                        s.accentSwatchRing,
                        selecionada && { borderColor: opt.hex },
                      ]}
                    >
                      <View style={[s.accentSwatch, { backgroundColor: opt.hex }]}>
                        {selecionada ? (
                          <Ionicons name="checkmark" size={16} color="#09090B" />
                        ) : bloqueada ? (
                          <Ionicons name="lock-closed" size={13} color="#09090B" />
                        ) : null}
                      </View>
                    </View>
                    <Text
                      variant="label"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                      maxFontSizeMultiplier={tokens.fontScaleLimits.badge}
                      style={[
                        s.accentOptionLabel,
                        isCompact && s.accentOptionLabelCompact,
                        selecionada && { color: tokens.text.primary },
                      ]}
                    >
                      {opt.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </SurfaceCard>

          <View style={[s.menuCard, { borderColor: accent.border }]}>
            <View style={[s.menuIcon, { backgroundColor: accent.soft }]}>
              <Ionicons name="sunny-outline" size={moderateScale(22)} color={accent.primary} />
            </View>
            <View style={s.menuText}>
              <Text style={s.menuLabel}>Não apagar a tela no treino</Text>
              <Text style={s.menuSub}>
                Mantém o celular desbloqueado enquanto o treino estiver aberto
              </Text>
            </View>
            <Switch
              value={manterTelaAcesa}
              onValueChange={alternarTelaAtiva}
              trackColor={{ false: tokens.surfaces.surface3, true: accent.border }}
              thumbColor={manterTelaAcesa ? accent.primary : tokens.text.muted}
              accessibilityLabel="Não apagar a tela no treino"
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
