import { abrirDocumentoLegal } from "../../services/legal/links-legais";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../components/ui/text";
import { StatusBar } from "expo-status-bar";
import { FeedbackModal, type FeedbackModalVariant } from "../../components/ui/feedback-modal";
import { supabase } from "../../services/supabase";
import { theme } from "../../theme/theme";
import { moderateScale, scale, verticalScale, safeBottomSpace, safeTopSpace } from "../../utils/responsive";

export function TermosDeUso({ navigation, route }: any) {
  const somenteLeitura = route?.params?.somenteLeitura === true;
  const [aceito, setAceito] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ visible: boolean; variant: FeedbackModalVariant; title: string; message: string }>({ visible: false, variant: "danger", title: "", message: "" });
  const closeFeedback = () => setFeedback(prev => ({ ...prev, visible: false }));

  const calcularProgresso = (event: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distanciaDoTopo = contentOffset.y;
    const alturaTotalOculta = contentSize.height - layoutMeasurement.height;

    if (alturaTotalOculta <= 0) {
      setProgresso(100);
      return;
    }

    const percentual = (distanciaDoTopo / alturaTotalOculta) * 100;
    setProgresso(Math.min(Math.max(percentual, 0), 100));
  };

  const handleAceitar = async () => {
    if (!aceito) return;

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        await supabase.from("termos_aceitos").insert({
          usuario_id: user.id,
          versao_termos: "1.1",
        });
      }

      await AsyncStorage.setItem("termos_aceitos", "true");
      navigation.replace("ChoiceScreen");
    } catch (error) {
      console.error(error);
      setFeedback({ visible: true, variant: "danger", title: "Erro", message: "Não foi possível salvar seu aceite. Tente novamente." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.barraProgressoFundo}>
        <View style={[styles.barraProgressoPreenchida, { width: `${progresso}%` }]} />
      </View>

      <View style={styles.glowTopLeft} />
      
      <View style={styles.header}>
        {somenteLeitura && (
          <TouchableOpacity style={styles.btnVoltar} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={22} color="#FFF" />
          </TouchableOpacity>
        )}
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark" size={32} color={theme.colors.primary} />
        </View>
        <Text style={styles.title}>Termos de Uso</Text>
      </View>

      <ScrollView
        style={styles.textContainer}
        onScroll={calcularProgresso}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
      >
        <Text style={styles.termosText}>
          Bem-vindo ao <Text style={styles.boldHighlight}>Match Trainer</Text>. Ao utilizar nossa plataforma, você concorda com os seguintes termos:
          {"\n\n"}
          <Text style={styles.bold}>1. NATUREZA DO SERVIÇO:</Text> O Match Trainer é uma plataforma de tecnologia que conecta alunos a Personal Trainers independentes. Nós fornecemos as ferramentas de gestão e acompanhamento, mas não somos responsáveis pela prescrição dos treinos ou pela qualidade técnica do serviço prestado pelos profissionais.
          {"\n\n"}
          <Text style={styles.bold}>2. ISENÇÃO DE RESPONSABILIDADE MÉDICA:</Text> O conteúdo e as ferramentas do aplicativo <Text style={styles.bold}>não substituem aconselhamento médico profissional, diagnóstico ou tratamento</Text>. O usuário reconhece que a prática de atividades físicas envolve riscos, devendo consultar um médico antes de iniciar qualquer programa de exercícios.
          {"\n\n"}
          <Text style={styles.bold}>3. RESPONSABILIDADE DOS PROFISSIONAIS:</Text> Todos os Personal Trainers devem possuir registro ativo e regular no Conselho Regional de Educação Física (CREF). A falsificação de credenciais resultará no banimento imediato e notificação às autoridades.
          {"\n\n"}
          <Text style={styles.bold}>4. PAGAMENTOS E ASSINATURAS:</Text> A relação financeira, contratos de consultoria e mensalidades de treinamento são acordados diretamente entre o Aluno e o Personal Trainer, atuando o Match Trainer apenas como facilitador tecnológico dessas conexões. Além disso, o aplicativo oferece assinaturas digitais auto-renováveis e recursos avulsos dentro da plataforma (Personal Pro, Personal Elite, Aluno Pro e Boost), processados exclusivamente via Google Play ou App Store. As assinaturas são renovadas automaticamente ao final de cada ciclo contratado, salvo cancelamento realizado diretamente nas configurações da sua conta na Google Play ou App Store com pelo menos 24 horas de antecedência da renovação.
          {"\n\n"}
          <Text style={styles.bold}>5. PRIVACIDADE E DADOS:</Text> Suas informações corporais, de saúde (anamnese/bioimpedância) e dados de contato são criptografados e compartilhados exclusivamente com o treinador que você autorizar. Jamais venderemos seus dados para terceiros.
          {"\n\n"}
          <Text style={styles.bold}>6. CONDUTA E RESPEITO:</Text> O Match Trainer mantém tolerância zero para assédio, discriminação, linguagem abusiva ou uso da plataforma para fins ilegais. Violações resultarão na exclusão permanente da conta.
          {"\n\n"}
          <Text style={{ fontStyle: 'italic', color: '#555' }}>Última atualização: Dezembro de 2026 • Versão 1.1</Text>
          {"\n\n\n"}
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        {somenteLeitura ? (
          <TouchableOpacity style={styles.btnOutline} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <LinearGradient colors={["rgba(255, 107, 0, 0.15)", "rgba(255, 107, 0, 0.02)"]} style={StyleSheet.absoluteFill} />
            <Text style={styles.btnOutlineText}>VOLTAR</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity style={styles.checkboxContainer} onPress={() => setAceito(!aceito)} activeOpacity={0.8}>
              <View style={[styles.checkbox, aceito && styles.checkboxChecked]}>
                {aceito && <Ionicons name="checkmark" size={16} color="#000" />}
              </View>
              <Text style={styles.checkboxLabel}>
                Li, compreendi e aceito os <Text style={{color: '#FFF'}}>Termos de Uso</Text> e a <Text style={{color: '#FFF'}}>Política de Privacidade</Text>.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btnOutline, !aceito && styles.btnDesabilitado]} onPress={handleAceitar} disabled={!aceito || loading} activeOpacity={0.8}>
              {aceito && <LinearGradient colors={["rgba(255, 107, 0, 0.15)", "rgba(255, 107, 0, 0.02)"]} style={StyleSheet.absoluteFill} />}
              {loading ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <Text style={[styles.btnOutlineText, !aceito && {color: '#555'}]}>Aceitar e Continuar</Text>
              )}
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity onPress={() => abrirDocumentoLegal("privacidade", navigation, "TermosDeUso")} style={styles.linkContainer}>
          <Text style={styles.linkText}>Ver Política de Privacidade Completa</Text>
        </TouchableOpacity>
      </View>

      <FeedbackModal visible={feedback.visible} variant={feedback.variant} title={feedback.title} message={feedback.message} onConfirm={closeFeedback} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#020202", paddingTop: safeTopSpace(Platform.OS === 'ios' ? verticalScale(50) : verticalScale(40)), position: 'relative' },

  glowTopLeft: { position: "absolute", top: verticalScale(-80), left: scale(-80), width: scale(300), height: scale(300), borderRadius: scale(150), backgroundColor: theme.colors.primary, opacity: 0.1, zIndex: 0 },

  barraProgressoFundo: { width: "100%", height: verticalScale(3), backgroundColor: "#111", position: "absolute", top: safeTopSpace(Platform.OS === 'ios' ? verticalScale(45) : verticalScale(35)), left: 0, zIndex: 10 },
  barraProgressoPreenchida: { height: "100%", backgroundColor: theme.colors.primary, shadowColor: theme.colors.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 5 },

  header: { flexDirection: 'row', alignItems: "center", marginBottom: verticalScale(20), paddingHorizontal: scale(25), zIndex: 1, marginTop: verticalScale(15) },
  btnVoltar: { width: scale(36), height: scale(36), borderRadius: scale(18), backgroundColor: "rgba(255,255,255,0.08)", justifyContent: "center", alignItems: "center", marginRight: scale(10) },
  iconCircle: { width: scale(48), height: scale(48), borderRadius: scale(24), backgroundColor: "rgba(255, 107, 0, 0.1)", justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255, 107, 0, 0.3)", marginRight: scale(15) },
  title: { fontFamily: theme.fonts.title, fontSize: moderateScale(28), color: "#FFF", letterSpacing: -0.5 },

  textContainer: { flex: 1, paddingHorizontal: scale(25), marginBottom: verticalScale(10), zIndex: 1 },
  termosText: { color: "#888", fontFamily: theme.fonts.body, fontSize: moderateScale(14), lineHeight: moderateScale(24) },
  bold: { color: "#FFF", fontWeight: "bold" },
  boldHighlight: { color: theme.colors.primary, fontWeight: "bold" },

  footer: { paddingHorizontal: scale(25), paddingTop: verticalScale(25), paddingBottom: safeBottomSpace(verticalScale(25)), backgroundColor: "#020202", borderTopWidth: 1, borderTopColor: "#111", zIndex: 1 },
  checkboxContainer: { flexDirection: "row", alignItems: "center", marginBottom: verticalScale(25) },
  checkbox: { width: scale(24), height: scale(24), borderRadius: moderateScale(8), borderWidth: 1.5, borderColor: "#444", justifyContent: "center", alignItems: "center", marginRight: scale(12), backgroundColor: "#0A0A0A" },
  checkboxChecked: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  checkboxLabel: { color: "#888", fontSize: moderateScale(13), flex: 1, lineHeight: moderateScale(18) },

  btnOutline: { flexDirection: "row", height: verticalScale(60), borderRadius: moderateScale(18), borderWidth: 1, borderColor: theme.colors.primary, justifyContent: "center", alignItems: "center", position: "relative" },
  btnDesabilitado: { borderColor: "#222", backgroundColor: "#0A0A0A" },
  btnOutlineText: { color: theme.colors.primary, fontSize: moderateScale(15), fontWeight: "900", letterSpacing: 0.5, textTransform: "uppercase" },

  linkContainer: { alignItems: "center", marginTop: verticalScale(20) },
  linkText: { color: "#666", fontSize: moderateScale(13), textDecorationLine: "underline" },
});