import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
    Alert,
    Animated,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";

import BotaoPrincipal from "../../../components/botao-principal";
import { Text, TextInput } from "../../../components/ui/text";
import { enviarAvaliacaoPersonal } from "../../../services/avaliacoes/avaliacoes-service";
import { theme } from "../../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../../utils/responsive";


export function Avaliar({ route, navigation }: any) {
  const { personalId, personalNome, personalFoto } = route.params;

  const [nota, setNota] = useState<number>(0);
  const [comentario, setComentario] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<boolean>(false);
  const [erroFoto, setErroFoto] = useState<boolean>(false);

  const [starScale] = useState(() => new Animated.Value(1));
  const [checkScale] = useState(() => new Animated.Value(0));

  const labelsNota: Record<number, string> = {
    1: "Péssimo",
    2: "Ruim",
    3: "Regular",
    4: "Bom",
    5: "Excelente",
  };

  const handleSelecionarNota = (valor: number) => {
    setNota(valor);
    starScale.setValue(0.8);
    Animated.spring(starScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const handleEnviar = async () => {
    if (loading) return;
    if (nota === 0) {
      Alert.alert("Atenção", "Escolha de 1 a 5 estrelas.");
      return;
    }
    setLoading(true);

    try {
      const res = await enviarAvaliacaoPersonal(personalId, nota, comentario);
      if (!res.ok) {
        Alert.alert(res.jaAvaliou ? "Avaliação já registrada" : "Erro", res.error);
        return;
      }

      setSucesso(true);
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } catch {
      Alert.alert("Erro", "Não foi possível enviar a avaliação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  if (sucesso) {
    return (
      <View style={[styles.container, styles.center]}>
        <Animated.View style={{ transform: [{ scale: checkScale }], alignItems: "center" }}>
          <LinearGradient colors={["rgba(0,230,118,0.2)", "rgba(0,0,0,0)"]} style={styles.successGlow} />
          <Ionicons name="checkmark-circle" size={moderateScale(100)} color="#00E676" />
          <Text style={styles.successText}>Avaliação enviada!</Text>
          <Text style={styles.successSubText}>Obrigado pelo seu feedback.</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        <View style={styles.header}>
          {personalFoto && !erroFoto ? (
            <Image
              source={{ uri: personalFoto }}
              style={styles.avatar}
              onError={() => setErroFoto(true)}
            />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              {personalNome ? (
                <Text style={styles.avatarInitial}>
                  {String(personalNome).trim().charAt(0).toUpperCase()}
                </Text>
              ) : (
                <Ionicons name="person" size={scale(34)} color="#71717A" />
              )}
            </View>
          )}
          <Text style={styles.title}>
            Como foi sua experiência com <Text style={styles.titleHighlight}>{personalNome?.split(" ")[0]}</Text>?
          </Text>
        </View>

        <Animated.View style={[styles.starsContainer, { transform: [{ scale: starScale }] }]}>
          {[1, 2, 3, 4, 5].map((estrela) => (
            <TouchableOpacity key={estrela} activeOpacity={0.7} onPress={() => handleSelecionarNota(estrela)}>
              <Ionicons
                name={estrela <= nota ? "star" : "star-outline"}
                size={scale(42)}
                color={estrela <= nota ? theme.colors.primary : "#444"}
                style={styles.star}
              />
            </TouchableOpacity>
          ))}
        </Animated.View>

        <Text style={styles.notaLabel}>
          {nota > 0 ? labelsNota[nota] : " "}
        </Text>

        <View style={styles.textAreaWrapper}>
          <TextInput
            style={styles.textArea}
            placeholder="Conte como foi o acompanhamento (opcional)"
            placeholderTextColor="#666"
            multiline
            maxLength={300}
            value={comentario}
            onChangeText={setComentario}
            textAlignVertical="top"
            cursorColor={theme.colors.primary}
            keyboardAppearance="dark"
          />
        </View>

        <View style={styles.buttonsContainer}>
          <BotaoPrincipal
            titulo={loading ? "Enviando..." : "Enviar avaliação"}
            onPress={handleEnviar}
            disabled={nota === 0 || loading}
          />

          <TouchableOpacity style={styles.ghostButton} onPress={() => navigation.goBack()} disabled={loading}>
            <Text style={styles.ghostButtonText}>Agora não</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#050505" },
  center: { justifyContent: "center", alignItems: "center" },
  content: { flexGrow: 1, paddingHorizontal: scale(20), paddingVertical: verticalScale(20), justifyContent: "center" },
  
  header: { alignItems: "center", marginBottom: verticalScale(30) },
  avatar: { width: scale(80), height: scale(80), borderRadius: moderateScale(40), backgroundColor: "#222", marginBottom: verticalScale(20), borderWidth: 2, borderColor: "rgba(255, 107, 0, 0.4)" },
  avatarFallback: { backgroundColor: "#14141D", justifyContent: "center", alignItems: "center" },
  avatarInitial: { color: theme.colors.primary, fontSize: moderateScale(30), fontWeight: "900" },
  title: { fontFamily: theme.fonts.title, fontSize: moderateScale(26), color: "#FFF", textAlign: "center", lineHeight: moderateScale(32) },
  titleHighlight: { color: theme.colors.primary },
  
  starsContainer: { flexDirection: "row", justifyContent: "center", marginBottom: verticalScale(10) },
  star: { marginHorizontal: scale(4) },
  
  notaLabel: { color: theme.colors.primary, fontFamily: theme.fonts.title, fontSize: moderateScale(20), textAlign: "center", marginBottom: verticalScale(30), height: verticalScale(25), letterSpacing: 1, textTransform: "uppercase" },
  
  textAreaWrapper: { backgroundColor: "rgba(255,255,255,0.03)", borderRadius: moderateScale(16), borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", padding: scale(4), marginBottom: verticalScale(25) },
  textArea: { color: "#FFF", paddingHorizontal: scale(15), paddingVertical: verticalScale(15), minHeight: verticalScale(120), fontSize: moderateScale(15), fontFamily: theme.fonts.body },
  
  buttonsContainer: { marginTop: verticalScale(10) },
  
  ghostButton: { paddingHorizontal: scale(15), paddingVertical: verticalScale(15), alignItems: "center", marginTop: verticalScale(10) },
  ghostButtonText: { color: "#888", fontSize: moderateScale(15), fontWeight: "bold" },
  
  successGlow: { position: "absolute", width: scale(150), height: scale(150), borderRadius: moderateScale(75), top: scale(-20) },
  successText: { fontFamily: theme.fonts.title, fontSize: moderateScale(28), color: "#FFF", marginTop: verticalScale(15) },
  successSubText: { color: "#AAA", fontSize: moderateScale(14), marginTop: verticalScale(8) }
});