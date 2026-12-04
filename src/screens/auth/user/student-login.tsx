import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { FeedbackModal, type FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { supabase } from "../../../services/supabase";
import { theme } from "../../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";

export function AlunoLogin({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);

  const [focoEmail, setFocoEmail] = useState(false);
  const [focoSenha, setFocoSenha] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: "warning", title: "", message: "" });
  const closeFeedback = () => setFeedback(prev => ({ ...prev, visible: false }));

  const handleLogin = async () => {
    if (!email || !senha) return setFeedback({ visible: true, variant: "warning", title: "Atenção", message: "Preencha seu e-mail e senha para continuar." });

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: senha,
      });

      if (error) throw error;

      if (data?.user) {
        const { data: userData } = await supabase
          .from("usuarios")
          .select("nome, cidade, telefone, preferencias, peso, setup_completo, modo_uso")
          .eq("id", data.user.id)
          .single();

        const { data: conexoesAtivas } = await supabase
          .from("conexoes")
          .select("id, status")
          .eq("usuario_id", data.user.id)
          .in("status", ["aguardando_assinatura", "aguardando_aluno", "aluno_ativo", "em_contato"])
          .order("atualizado_em", { ascending: false })
          .limit(1);

        if (conexoesAtivas && conexoesAtivas.length > 0) {
          const conexaoRecente = conexoesAtivas[0];

          if (conexaoRecente.status === "aguardando_assinatura" || conexaoRecente.status === "aguardando_aluno") {
            if (!userData?.telefone || !userData?.peso) {
              navigation.reset({ index: 0, routes: [{ name: "MiniOnboarding", params: { conexaoId: conexaoRecente.id } }] });
              return;
            } else {
              navigation.reset({ index: 0, routes: [{ name: "PropostaAluno", params: { conexaoId: conexaoRecente.id } }] });
              return;
            }
          }

          if (conexaoRecente.status === "aluno_ativo" || conexaoRecente.status === "em_contato") {
            navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { conexaoId: conexaoRecente.id } }] });
            return;
          }
        }

        if (userData) {
          if (!userData.nome || !userData.cidade || !userData.telefone || !userData.preferencias) {
            if (userData.preferencias?.setup_completo === true || userData.setup_completo === true) {
              const modoUso = userData.modo_uso;
              if (modoUso === "autonomo") {
                navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { modoAutonomo: true } }] });
              } else if (!modoUso || modoUso === "indefinido") {
                navigation.reset({ index: 0, routes: [{ name: "AlunoModoEscolha" }] });
              } else {
                navigation.replace("UsuarioTabs");
              }
            } else {
              navigation.reset({ index: 0, routes: [{ name: "AlunoSetup" }] });
            }
          } else {
            const modoUso = userData.modo_uso;
            if (modoUso === "autonomo") {
              navigation.reset({ index: 0, routes: [{ name: "AlunoDashboard", params: { modoAutonomo: true } }] });
            } else if (!modoUso || modoUso === "indefinido") {
              navigation.reset({ index: 0, routes: [{ name: "AlunoModoEscolha" }] });
            } else {
              navigation.replace("UsuarioTabs");
            }
          }
        } else {
          navigation.reset({ index: 0, routes: [{ name: "AlunoSetup" }] });
        }
      }
    } catch (error) {
      setFeedback({ visible: true, variant: "danger", title: "Ops!", message: "E-mail ou senha incorretos. Tente novamente." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar style="light" />
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <View style={styles.headerAbsolute}>
        <TouchableOpacity style={styles.btnVoltar} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color="#FFF" style={{ marginLeft: -2 }} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 0}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.innerContent}>
            
            <View style={styles.header}>
              <View style={styles.iconWrapper}>
                <View style={styles.iconGlow} />
                <LinearGradient colors={["rgba(255, 107, 0, 0.25)", "rgba(255, 107, 0, 0.02)"]} style={styles.iconCircle}>
                  <Ionicons name="person" size={32} color={theme.colors.primary} />
                </LinearGradient>
              </View>
              <Text style={styles.title}>
                Bem-vindo(a) {"\n"}
                <Text style={styles.titleHighlight}>de volta.</Text>
              </Text>
              <Text style={styles.subtitle}>Acesse sua conta para continuar sua jornada de treinos.</Text>
            </View>

            <View style={styles.form}>
              <View style={[styles.inputBox, focoEmail && styles.inputBoxFocused]}>
                <Ionicons name="mail-outline" size={20} color={focoEmail ? theme.colors.primary : "#555"} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, Platform.OS === "web" ? { outlineStyle: "none" as any } : {}]}
                  placeholder="Seu e-mail"
                  placeholderTextColor="#555"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocoEmail(true)}
                  onBlur={() => setFocoEmail(false)}
                  cursorColor={theme.colors.primary}
                  keyboardAppearance="dark"
                />
              </View>

              <View style={[styles.inputBox, focoSenha && styles.inputBoxFocused]}>
                <Ionicons name="lock-closed-outline" size={20} color={focoSenha ? theme.colors.primary : "#555"} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, Platform.OS === "web" ? { outlineStyle: "none" as any } : {}]}
                  placeholder="Sua senha"
                  placeholderTextColor="#555"
                  secureTextEntry={!mostrarSenha}
                  value={senha}
                  onChangeText={setSenha}
                  onFocus={() => setFocoSenha(true)}
                  onBlur={() => setFocoSenha(false)}
                  cursorColor={theme.colors.primary}
                  keyboardAppearance="dark"
                  textContentType="oneTimeCode"
                  autoComplete="off"
                />
                <TouchableOpacity onPress={() => setMostrarSenha(!mostrarSenha)} style={styles.eyeIcon} activeOpacity={0.7}>
                  <Ionicons name={mostrarSenha ? "eye-off-outline" : "eye-outline"} size={20} color={mostrarSenha ? theme.colors.primary : "#555"} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.forgotPassword} onPress={() => navigation.navigate("EsqueciSenha")} activeOpacity={0.7}>
                <Text style={styles.forgotPasswordText}>Esqueceu a senha?</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.btnOutline, loading && { opacity: 0.7 }]} onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
                <LinearGradient colors={["rgba(255, 107, 0, 0.1)", "rgba(255, 107, 0, 0.02)"]} style={StyleSheet.absoluteFill} />
                <Text style={styles.btnOutlineText}>{loading ? "Acessando..." : "Entrar na Conta"}</Text>
                {!loading && <Ionicons name="arrow-forward" size={18} color={theme.colors.primary} style={{ marginLeft: 8 }} />}
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Ainda não tem conta?</Text>
              <TouchableOpacity onPress={() => navigation.navigate("AlunoCadastro")} activeOpacity={0.7} style={styles.footerButton}>
                <Text style={styles.registerTextHighlight}>Criar conta grátis</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <FeedbackModal visible={feedback.visible} variant={feedback.variant} title={feedback.title} message={feedback.message} onConfirm={closeFeedback} />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: "#020202", position: "relative" },
  glowTopLeft: { position: "absolute", top: verticalScale(-80), left: scale(-80), width: scale(300), height: scale(300), borderRadius: scale(150), backgroundColor: theme.colors.primary, opacity: 0.12},
  glowBottomRight: { position: "absolute", bottom: verticalScale(-80), right: scale(-80), width: scale(350), height: scale(350), borderRadius: scale(175), backgroundColor: theme.colors.primary, opacity: 0.1},

  headerAbsolute: { position: "absolute", top: Platform.OS === "ios" ? verticalScale(50) : verticalScale(40), left: scale(20), zIndex: 10 },
  btnVoltar: { backgroundColor: "rgba(255,255,255,0.05)", width: scale(40), height: scale(40), borderRadius: scale(12), justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },

  scrollContent: { flexGrow: 1 },
  innerContent: { paddingHorizontal: scale(24), paddingTop: Platform.OS === "ios" ? verticalScale(140) : verticalScale(110), paddingBottom: verticalScale(40) },

  header: { alignItems: "center", marginBottom: verticalScale(40), marginTop: verticalScale(10) },
  iconWrapper: { position: "relative", marginBottom: verticalScale(20), justifyContent: "center", alignItems: "center" },
  iconGlow: { position: "absolute", width: scale(70), height: scale(70), borderRadius: scale(35), backgroundColor: theme.colors.primary, opacity: 0.3 },
  iconCircle: { width: scale(74), height: scale(74), borderRadius: scale(24), justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255, 107, 0, 0.5)", backgroundColor: "#0A0A0A" },

  title: { fontFamily: theme.fonts.title, fontSize: moderateScale(36), color: "#FFF", letterSpacing: -0.5, lineHeight: moderateScale(42), textAlign: "center" },
  titleHighlight: { color: theme.colors.primary },
  subtitle: { fontFamily: theme.fonts.body, fontSize: moderateScale(14), color: "#888", marginTop: verticalScale(12), lineHeight: moderateScale(22), textAlign: "center", paddingHorizontal: scale(20) },

  form: { width: "100%" },
  inputBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#0A0A0A", borderRadius: moderateScale(16), borderWidth: 1, borderColor: "#1A1A1A", paddingLeft: scale(16), marginBottom: verticalScale(16), height: verticalScale(60) },
  inputBoxFocused: { borderColor: theme.colors.primary, backgroundColor: "rgba(255, 107, 0, 0.05)" },
  inputIcon: { marginRight: scale(12) },
  input: { flex: 1, color: "#FFF", fontSize: moderateScale(16), fontFamily: theme.fonts.body, height: "100%", backgroundColor: "transparent" },
  eyeIcon: { paddingHorizontal: scale(16), height: "100%", justifyContent: "center" },

  forgotPassword: { alignSelf: "flex-end", marginBottom: verticalScale(35), marginTop: verticalScale(5), paddingVertical: verticalScale(5) },
  forgotPasswordText: { color: "#666", fontFamily: theme.fonts.body, fontSize: moderateScale(13), fontWeight: "700" },

  btnOutline: { flexDirection: "row", marginTop: verticalScale(10), height: verticalScale(60), borderRadius: moderateScale(18), borderWidth: 1, borderColor: theme.colors.primary, justifyContent: "center", alignItems: "center", position: "relative", overflow: "hidden" },
  btnOutlineText: { color: theme.colors.primary, fontSize: moderateScale(16), fontWeight: "bold", letterSpacing: 0.5, textTransform: "uppercase" },

  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: verticalScale(45) },
  footerText: { color: "#666", fontFamily: theme.fonts.body, fontSize: moderateScale(14) },
  footerButton: { flexDirection: "row", alignItems: "center", paddingLeft: scale(8) },
  registerTextHighlight: { color: theme.colors.primary, fontFamily: theme.fonts.title, fontSize: moderateScale(14), fontWeight: "bold", marginLeft: scale(6), letterSpacing: 0.5 },
});