import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../../../components/ui/text";
import * as Linking from "expo-linking";
import { FeedbackModal, type FeedbackModalVariant } from "../../../components/ui/feedback-modal";
import { supabase } from "../../../services/supabase";
import { theme } from "../../../theme/theme";
import { moderateScale, scale, verticalScale, safeTopSpace } from "../../../utils/responsive";
import { validateStrongPassword } from "../../../utils/password-validation";

import { ModalScroll } from "../../../components/ui/modal-scroll";
export function AlunoCadastro({ navigation }: any) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [loading, setLoading] = useState(false);

  const [inputFocado, setInputFocado] = useState<string | null>(null);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [modalSucesso, setModalSucesso] = useState(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: "warning", title: "", message: "" });
  const closeFeedback = () => setFeedback(prev => ({ ...prev, visible: false }));

  const handleCadastro = async () => {
    if (!nome || !email || !senha || !confirmarSenha) return setFeedback({ visible: true, variant: "warning", title: "Atenção", message: "Por favor, preencha todos os campos." });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) return setFeedback({ visible: true, variant: "warning", title: "E-mail Inválido", message: "Por favor, digite um e-mail válido." });
    const pwdCheck = validateStrongPassword(senha);
    if (!pwdCheck.valid) return setFeedback({ visible: true, variant: "warning", title: "Senha Fraca", message: pwdCheck.message });
    if (senha !== confirmarSenha) return setFeedback({ visible: true, variant: "warning", title: "Atenção", message: "As senhas não coincidem." });

    setLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: senha,
        options: {
          data: { nome: nome.trim(), tipo: "cliente" },
          emailRedirectTo: Linking.createURL("AlunoLogin"),
        },
      });

      if (error) throw error;
      setModalSucesso(true);
    } catch (error: any) {
      setFeedback({ visible: true, variant: "danger", title: "Erro no Cadastro", message: error.message || "Não foi possível concluir o cadastro." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      <View style={styles.glowTopLeft} />
      <View style={styles.glowBottomRight} />

      <BlurView intensity={Platform.OS === "ios" ? 80 : 100} tint="dark" experimentalBlurMethod="dimezisBlurView" style={styles.headerGlass}>
        <TouchableOpacity style={styles.btnVoltar} onPress={() => navigation.navigate("ChoiceScreen")} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color="#FFF" style={{ marginLeft: -2 }} />
        </TouchableOpacity>
      </BlurView>

      <KeyboardAvoidingView style={styles.keyboardView} behavior="padding" keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 0}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>
              Sua jornada {"\n"}
              <Text style={styles.titleHighlight}>começa aqui.</Text>
            </Text>
            <Text style={styles.subtitle}>Crie sua conta gratuitamente e encontre o profissional ideal para o seu objetivo.</Text>
          </View>

          <TouchableOpacity style={styles.vipButton} activeOpacity={0.8} onPress={() => navigation.navigate("AtivarConvite")}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.15)", "rgba(255, 107, 0, 0.05)"]} style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="ticket-confirmation-outline" size={26} color={theme.colors.primary} />
            <View style={styles.vipButtonTextWrap}>
              <Text style={styles.vipButtonTitle}>Já tenho um Personal</Text>
              <Text style={styles.vipButtonDesc}>Ativar meu código de convite</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
          </TouchableOpacity>

          <View style={styles.form}>
            <View style={[styles.inputContainer, inputFocado === "nome" && styles.inputContainerFocused]}>
              <Ionicons name="person-outline" size={20} color={inputFocado === "nome" ? theme.colors.primary : "#555"} style={styles.icon} />
              <TextInput style={[styles.input, Platform.OS === "web" ? { outlineStyle: "none" as any } : {}]} placeholder="Como quer ser chamado?" placeholderTextColor="#555" value={nome} onChangeText={setNome} onFocus={() => setInputFocado("nome")} onBlur={() => setInputFocado(null)} autoCapitalize="words" autoCorrect={false} cursorColor={theme.colors.primary} keyboardAppearance="dark" />
            </View>

            <View style={[styles.inputContainer, inputFocado === "email" && styles.inputContainerFocused]}>
              <Ionicons name="mail-outline" size={20} color={inputFocado === "email" ? theme.colors.primary : "#555"} style={styles.icon} />
              <TextInput style={[styles.input, Platform.OS === "web" ? { outlineStyle: "none" as any } : {}]} placeholder="Seu melhor e-mail" placeholderTextColor="#555" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail} onFocus={() => setInputFocado("email")} onBlur={() => setInputFocado(null)} cursorColor={theme.colors.primary} keyboardAppearance="dark" />
            </View>

            <View style={[styles.inputContainer, inputFocado === "senha" && styles.inputContainerFocused]}>
              <Ionicons name="lock-closed-outline" size={20} color={inputFocado === "senha" ? theme.colors.primary : "#555"} style={styles.icon} />
              <TextInput 
                style={[styles.input, Platform.OS === "web" ? { outlineStyle: "none" as any } : {}]} 
                placeholder="Crie uma senha forte" 
                placeholderTextColor="#555" 
                secureTextEntry={!mostrarSenha} 
                value={senha} 
                onChangeText={setSenha} 
                onFocus={() => setInputFocado("senha")} 
                onBlur={() => setInputFocado(null)} 
                cursorColor={theme.colors.primary} 
                keyboardAppearance="dark"
                textContentType="oneTimeCode" 
                autoComplete="off" 
              />
              <TouchableOpacity onPress={() => setMostrarSenha(!mostrarSenha)} style={styles.eyeIcon}><Ionicons name={mostrarSenha ? "eye-off-outline" : "eye-outline"} size={20} color={mostrarSenha ? theme.colors.primary : "#555"} /></TouchableOpacity>
            </View>

            {senha.length > 0 && (() => {
              const pw = validateStrongPassword(senha);
              const labels = { fraca: "Mínimo 8 caracteres", media: "Senha boa", forte: "Senha forte" };
              return (
                <View style={styles.passwordStrength}>
                  <View style={[styles.strengthBar, pw.hasMinLength && styles.strengthBarActive]} />
                  <View style={[styles.strengthBar, pw.hasGoodLength && styles.strengthBarActive]} />
                  <View style={[styles.strengthBar, pw.strength === "forte" && styles.strengthBarActive]} />
                  <Text style={styles.strengthText}>{labels[pw.strength]}</Text>
                </View>
              );
            })()}

            <View style={[styles.inputContainer, inputFocado === "confirmar" && styles.inputContainerFocused]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={inputFocado === "confirmar" ? theme.colors.primary : "#555"} style={styles.icon} />
              <TextInput
                style={[styles.input, Platform.OS === "web" ? { outlineStyle: "none" as any } : {}]}
                placeholder="Repita a senha"
                placeholderTextColor="#555"
                secureTextEntry={!mostrarConfirmarSenha} 
                value={confirmarSenha} 
                onChangeText={setConfirmarSenha} 
                onFocus={() => setInputFocado("confirmar")} 
                onBlur={() => setInputFocado(null)} 
                cursorColor={theme.colors.primary} 
                keyboardAppearance="dark" 
                textContentType="oneTimeCode" 
                autoComplete="off"
              />
              <TouchableOpacity onPress={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)} style={styles.eyeIcon}><Ionicons name={mostrarConfirmarSenha ? "eye-off-outline" : "eye-outline"} size={20} color={mostrarConfirmarSenha ? theme.colors.primary : "#555"} /></TouchableOpacity>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity style={[styles.btnOutline, loading && { opacity: 0.7 }]} onPress={handleCadastro} disabled={loading} activeOpacity={0.8}>
                <LinearGradient colors={["rgba(255, 107, 0, 0.1)", "rgba(255, 107, 0, 0.02)"]} style={StyleSheet.absoluteFill} />
                <Text style={styles.btnOutlineText}>{loading ? "Criando conta..." : "Criar Conta Grátis"}</Text>
                {!loading && <Ionicons name="arrow-forward" size={18} color={theme.colors.primary} style={{ marginLeft: 8 }} />}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.benefitsWrapper}>
            <View style={styles.benefitsHeaderRow}>
              <View style={styles.benefitsHeaderLine} />
              <Text style={styles.benefitsTitle}>Vantagens exclusivas</Text>
              <View style={styles.benefitsHeaderLine} />
            </View>

            <View style={styles.benefitCard}>
              <View style={styles.benefitIconBg}>
                <MaterialCommunityIcons name="magnify-scan" size={22} color={theme.colors.primary} />
              </View>
              <View style={styles.benefitTextWrap}>
                <Text style={styles.benefitTitle}>Busca Inteligente</Text>
                <Text style={styles.benefitDesc}>Profissionais qualificados perto de você.</Text>
              </View>
            </View>

            <View style={styles.benefitCard}>
              <View style={styles.benefitIconBg}>
                <Ionicons name="chatbubbles-outline" size={22} color={theme.colors.primary} />
              </View>
              <View style={styles.benefitTextWrap}>
                <Text style={styles.benefitTitle}>Contato Direto</Text>
                <Text style={styles.benefitDesc}>Fale com treinadores sem intermediários.</Text>
              </View>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Já tem uma conta?</Text>
            <TouchableOpacity onPress={() => navigation.navigate("AlunoLogin")} activeOpacity={0.7} style={styles.footerButton}>
              <Text style={styles.footerLink}>Fazer Login</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={modalSucesso}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setModalSucesso(false);
          navigation.navigate("AlunoLogin");
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalGlow} />
            <ModalScroll centered>
              <View style={styles.modalIconWrapper}>
                <MaterialCommunityIcons name="email-fast-outline" size={38} color={theme.colors.primary} />
              </View>
              <Text style={styles.modalTitle}>Quase lá!</Text>
              <Text style={styles.modalText}>Enviamos um link de confirmação para{"\n"}<Text style={styles.modalEmail}>{email}</Text>{"\n\n"}Verifique sua caixa de entrada e ative sua conta antes de fazer o login.</Text>
              <TouchableOpacity style={styles.modalBtnOutline} onPress={() => { setModalSucesso(false); navigation.navigate("AlunoLogin"); }} activeOpacity={0.8}>
                <Text style={styles.modalBtnOutlineText}>IR PARA O LOGIN</Text>
              </TouchableOpacity>
            </ModalScroll>
          </View>
        </View>
      </Modal>

      <FeedbackModal visible={feedback.visible} variant={feedback.variant} title={feedback.title} message={feedback.message} onConfirm={closeFeedback} />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: "#020202", position: "relative" },
  keyboardView: { flex: 1 },

  glowTopLeft: { position: "absolute", top: verticalScale(-50), left: scale(-50), width: scale(200), height: scale(200), borderRadius: scale(100), backgroundColor: theme.colors.primary, opacity: 0.15},
  glowBottomRight: { position: "absolute", bottom: verticalScale(-50), right: scale(-50), width: scale(250), height: scale(250), borderRadius: scale(125), backgroundColor: theme.colors.primary, opacity: 0.1},

  headerGlass: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 100, flexDirection: "row", alignItems: "center", paddingTop: safeTopSpace(Platform.OS === "ios" ? verticalScale(50) : verticalScale(40)), paddingBottom: verticalScale(15), paddingHorizontal: scale(20), borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.05)", backgroundColor: Platform.OS === "android" ? "rgba(0,0,0,0.8)" : "transparent" },
  btnVoltar: { width: scale(40), height: scale(40), borderRadius: scale(12), backgroundColor: "rgba(255,255,255,0.05)", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },

  scrollContent: { flexGrow: 1, paddingHorizontal: scale(24), paddingTop: safeTopSpace(Platform.OS === "ios" ? verticalScale(120) : verticalScale(110)), paddingBottom: verticalScale(40) },

  headerTextContainer: { marginBottom: verticalScale(25), alignItems: "center" },
  title: { fontFamily: theme.fonts.title, fontSize: moderateScale(34), color: "#FFF", letterSpacing: -0.5, lineHeight: moderateScale(40), textAlign: "center" },
  titleHighlight: { color: theme.colors.primary },
  subtitle: { fontFamily: theme.fonts.body, fontSize: moderateScale(14), color: "#888", marginTop: verticalScale(12), lineHeight: moderateScale(22), textAlign: "center", paddingHorizontal: scale(10) },

  vipButton: { flexDirection: "row", alignItems: "center", backgroundColor: "#0A0A0A", borderWidth: 1, borderColor: "rgba(255, 107, 0, 0.4)", borderRadius: moderateScale(18), paddingVertical: verticalScale(16), paddingHorizontal: scale(20), marginBottom: verticalScale(28), overflow: 'hidden' },
  vipButtonTextWrap: { flex: 1, marginLeft: scale(14) },
  vipButtonTitle: { color: "#FFF", fontSize: moderateScale(15), fontFamily: theme.fonts.title, fontWeight: "bold", letterSpacing: 0.5 },
  vipButtonDesc: { color: "#AAA", fontFamily: theme.fonts.body, fontSize: moderateScale(12), marginTop: verticalScale(2) },

  form: { width: "100%", gap: verticalScale(16) },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#0A0A0A", borderRadius: moderateScale(16), borderWidth: 1, borderColor: "#1A1A1A", paddingLeft: scale(16), height: verticalScale(60) },
  inputContainerFocused: { borderColor: theme.colors.primary, backgroundColor: "rgba(255, 107, 0, 0.05)" },
  icon: { marginRight: scale(12) },
  eyeIcon: { paddingHorizontal: scale(16), height: "100%", justifyContent: "center" },
  input: { flex: 1, color: "#FFF", fontFamily: theme.fonts.body, fontSize: moderateScale(15), height: "100%", backgroundColor: "transparent" },

  passwordStrength: { flexDirection: "row", alignItems: "center", gap: scale(6), marginTop: verticalScale(-8), marginBottom: verticalScale(4), paddingHorizontal: scale(4) },
  strengthBar: { width: scale(40), height: 3, borderRadius: 2, backgroundColor: "#1A1A1A" },
  strengthBarActive: { backgroundColor: "#00E676" },
  strengthText: { fontFamily: theme.fonts.body, fontSize: moderateScale(11), color: "#71717A", marginLeft: scale(4) },
  buttonContainer: { marginTop: verticalScale(10) },
  
  btnOutline: { flexDirection: "row", height: verticalScale(60), borderRadius: moderateScale(18), borderWidth: 1, borderColor: theme.colors.primary, justifyContent: "center", alignItems: "center", position: "relative", overflow: "hidden" },
  btnOutlineText: { color: theme.colors.primary, fontSize: moderateScale(16), fontWeight: "bold", letterSpacing: 0.5, textTransform: "uppercase" },

  benefitsWrapper: { marginTop: verticalScale(45) },
  benefitsHeaderRow: { flexDirection: "row", alignItems: "center", marginBottom: verticalScale(20) },
  benefitsHeaderLine: { flex: 1, height: 1, backgroundColor: "#1A1A1A" },
  benefitsTitle: { color: "#555", fontSize: moderateScale(11), textTransform: "uppercase", fontWeight: "900", letterSpacing: 1.5, marginHorizontal: scale(12) },
  benefitCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#0A0A0A", paddingHorizontal: scale(18), paddingVertical: verticalScale(18), borderRadius: moderateScale(18), marginBottom: verticalScale(12), borderWidth: 1, borderColor: "#1A1A1A" },
  benefitIconBg: { width: scale(44), height: scale(44), borderRadius: moderateScale(12), backgroundColor: "rgba(255,107,0,0.1)", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255, 107, 0, 0.3)" },
  benefitTextWrap: { flex: 1, marginLeft: scale(16) },
  benefitTitle: { color: "#FFF", fontSize: moderateScale(15), fontWeight: "900", marginBottom: verticalScale(4), letterSpacing: 0.5 },
  benefitDesc: { color: "#777", fontSize: moderateScale(12), lineHeight: moderateScale(18) },

  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: verticalScale(40) },
  footerText: { color: "#666", fontFamily: theme.fonts.body, fontSize: moderateScale(14) },
  footerButton: { flexDirection: "row", alignItems: "center", paddingLeft: scale(8) },
  footerLink: { color: theme.colors.primary, fontFamily: theme.fonts.title, fontSize: moderateScale(14), fontWeight: "bold", letterSpacing: 0.5 },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", alignItems: "center", paddingHorizontal: scale(24) },
  modalBox: { maxHeight: "90%", backgroundColor: "#0A0A0A", width: "100%", borderRadius: moderateScale(28), padding: scale(32), alignItems: "center", borderWidth: 1, borderColor: "#1A1A1A", position: "relative", overflow: "hidden" },
  modalGlow: { position: "absolute", top: -50, width: 200, height: 200, backgroundColor: theme.colors.primary, opacity: 0.1, borderRadius: 100},
  modalIconWrapper: { width: scale(70), height: scale(70), borderRadius: scale(35), backgroundColor: "rgba(255, 107, 0, 0.1)", justifyContent: "center", alignItems: "center", marginBottom: verticalScale(20), borderWidth: 1, borderColor: "rgba(255, 107, 0, 0.3)" },
  modalTitle: { flexShrink: 1, color: "#FFF", fontSize: moderateScale(24), fontFamily: theme.fonts.title, marginBottom: verticalScale(12) },
  modalText: { color: "#888", fontFamily: theme.fonts.body, fontSize: moderateScale(14), textAlign: "center", lineHeight: moderateScale(22), marginBottom: verticalScale(30) },
  modalEmail: { color: "#FFF", fontWeight: "900" },
  modalBtnOutline: { width: "100%", height: verticalScale(56), borderRadius: moderateScale(16), backgroundColor: "rgba(255, 107, 0, 0.14)", borderWidth: 1.5, borderColor: "#FF6B00", justifyContent: "center", alignItems: "center" },
  modalBtnOutlineText: { color: "#FF6B00", fontSize: moderateScale(15), fontFamily: "DMSans_700Bold", textTransform: "uppercase", letterSpacing: 0.5 },
});