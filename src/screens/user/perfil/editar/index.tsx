import React from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Botao } from "../../../../components/ui/botao";
import { BotaoVoltar } from "../../../../components/ui/botao-voltar";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { Text, TextInput } from "../../../../components/ui/text";
import { theme } from "../../../../theme/theme";
import { PrivacidadeContaSection } from "./components/privacidade-conta-section";
import { styles } from "./styles";
import { useEditarPerfil } from "./use-editar-perfil";

const OPCOES_GENERO = ["Masculino", "Feminino", "Outro"];

export function EditarPerfilAluno({ navigation }: any) {
  const { state, actions } = useEditarPerfil(navigation);
  const webOutline = Platform.OS === "web" ? { outlineStyle: "none" as any } : {};

  if (state.loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <BotaoVoltar onPress={actions.voltar} />
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={styles.headerTitle}>Editar Perfil</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { flexGrow: 1 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.photoSection}>
          <TouchableOpacity onPress={actions.escolherFoto} style={styles.avatarContainer} activeOpacity={0.8}>
            <LinearGradient colors={[theme.colors.primary, "rgba(255, 107, 0, 0.2)"]} style={styles.avatarRing}>
              {state.fotoUri ? (
                <Image source={{ uri: state.fotoUri }} style={styles.avatarImage} />
              ) : (
                <View style={[styles.avatarImage, { justifyContent: "center", alignItems: "center" }]}>
                  <Ionicons name="person" size={44} color="#666" />
                </View>
              )}
            </LinearGradient>
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={16} color="#000" />
            </View>
          </TouchableOpacity>
          <Text style={styles.userNameDisplay}>{state.nome || "Seu Nome"}</Text>
        </View>

        <View style={styles.cardGeral}>
          <View style={styles.cardHeaderBox}>
            <View style={styles.iconHeaderWrapper}>
              <Ionicons name="person" size={16} color={theme.colors.primary} />
            </View>
            <Text style={styles.cardHeaderTitle}>Identificação</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Nome Completo</Text>
            <View style={[styles.inputContainer, state.inputFocado === "nome" && styles.inputContainerFocused]}>
              <Ionicons name="person-outline" size={20} color={state.inputFocado === "nome" ? theme.colors.primary : "#FF6B00"} style={styles.inputIcon} />
              <TextInput style={[styles.input, webOutline]} value={state.nome} onChangeText={actions.setNome} placeholderTextColor="#666" placeholder="Como quer ser chamado?" onFocus={() => actions.setInputFocado("nome")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Seu Gênero</Text>
            <View style={styles.chipsRow}>
              {OPCOES_GENERO.map((op) => {
                const ativo = state.genero === op;
                return (
                  <TouchableOpacity key={op} style={[styles.chip, ativo && styles.chipAtivo]} onPress={() => actions.setGenero(op)} activeOpacity={0.75}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.chipText, ativo && styles.chipTextAtivo]}>{op}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.formGroup, { flex: 1, minWidth: 0, marginRight: 8 }]}>
              <Text style={styles.label}>Nascimento</Text>
              <View style={[styles.inputContainer, state.inputFocado === "nasc" && styles.inputContainerFocused]}>
                <Ionicons name="calendar-outline" size={18} color={state.inputFocado === "nasc" ? theme.colors.primary : "#FF6B00"} style={styles.inputIcon} />
                <TextInput style={[styles.inputHalf, webOutline]} keyboardType="number-pad" maxLength={10} value={state.dataNascimento} placeholder="DD/MM/AAAA" placeholderTextColor="#666" onChangeText={actions.formatarData} onFocus={() => actions.setInputFocado("nasc")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
              </View>
            </View>
            <View style={[styles.formGroup, { flex: 1, minWidth: 0, marginLeft: 8 }]}>
              <Text style={styles.label}>WhatsApp</Text>
              <View style={[styles.inputContainer, state.inputFocado === "whats" && styles.inputContainerFocused]}>
                <MaterialCommunityIcons name="whatsapp" size={18} color={state.inputFocado === "whats" ? theme.colors.primary : "#FF6B00"} style={styles.inputIcon} />
                <TextInput style={[styles.inputHalf, webOutline]} keyboardType="number-pad" value={state.telefone} onChangeText={actions.formatarWhatsApp} placeholder="(00) 00000" placeholderTextColor="#666" onFocus={() => actions.setInputFocado("whats")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.cardHeaderBox}>
            <View style={styles.iconHeaderWrapper}>
              <MaterialCommunityIcons name="radar" size={18} color={theme.colors.primary} />
            </View>
            <Text style={styles.cardHeaderTitle}>Radar GPS</Text>
          </View>

          <TouchableOpacity style={styles.btnLocationPremium} onPress={actions.buscarLocalizacao} disabled={state.buscandoLocal} activeOpacity={0.8}>
            {state.buscandoLocal ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <>
                <MaterialCommunityIcons name="map-marker-radius" size={20} color={theme.colors.primary} />
                <Text style={styles.btnLocationText}>Sincronizar Localização Atual</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.row}>
            <View style={[styles.formGroup, { flex: 1, minWidth: 0, marginRight: 8 }]}>
              <Text style={styles.label}>Cidade</Text>
              <View style={[styles.inputContainer, state.inputFocado === "cidade" && styles.inputContainerFocused]}>
                <TextInput style={[styles.inputLocation, webOutline]} value={state.cidade} onChangeText={actions.setCidade} placeholder="Sua cidade" placeholderTextColor="#666" onFocus={() => actions.setInputFocado("cidade")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
              </View>
            </View>
            <View style={[styles.formGroup, { flex: 1, minWidth: 0, marginLeft: 8 }]}>
              <Text style={styles.label}>Bairro</Text>
              <View style={[styles.inputContainer, state.inputFocado === "bairro" && styles.inputContainerFocused]}>
                <TextInput style={[styles.inputLocation, webOutline]} value={state.bairro} onChangeText={actions.setBairro} placeholder="Seu bairro" placeholderTextColor="#666" onFocus={() => actions.setInputFocado("bairro")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.cardHeaderBox}>
            <View style={styles.iconHeaderWrapper}>
              <Ionicons name="body" size={16} color={theme.colors.primary} />
            </View>
            <Text style={styles.cardHeaderTitle}>Biometria Básica</Text>
          </View>

          <View style={styles.row}>
            <View style={[styles.formGroup, { flex: 1, minWidth: 0, marginRight: 8 }]}>
              <Text style={styles.label}>Peso (kg)</Text>
              <View style={[styles.inputContainer, state.inputFocado === "peso" && styles.inputContainerFocused]}>
                <MaterialCommunityIcons name="scale-bathroom" size={18} color={state.inputFocado === "peso" ? theme.colors.primary : "#FF6B00"} style={styles.inputIcon} />
                <TextInput style={[styles.inputHalf, webOutline]} keyboardType="decimal-pad" maxLength={6} value={state.peso} onChangeText={actions.formatarPeso} placeholder="Ex: 80.5" placeholderTextColor="#666" onFocus={() => actions.setInputFocado("peso")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
              </View>
            </View>
            <View style={[styles.formGroup, { flex: 1, minWidth: 0, marginLeft: 8 }]}>
              <Text style={styles.label}>Altura (cm)</Text>
              <View style={[styles.inputContainer, state.inputFocado === "altura" && styles.inputContainerFocused]}>
                <MaterialCommunityIcons name="human-male-height" size={18} color={state.inputFocado === "altura" ? theme.colors.primary : "#FF6B00"} style={styles.inputIcon} />
                <TextInput style={[styles.inputHalf, webOutline]} keyboardType="number-pad" maxLength={3} value={state.altura} onChangeText={actions.formatarAltura} placeholder="Ex: 180" placeholderTextColor="#666" onFocus={() => actions.setInputFocado("altura")} onBlur={() => actions.setInputFocado(null)} keyboardAppearance="dark" />
              </View>
            </View>
          </View>

          <View style={styles.targetWeightBox}>
            <View style={styles.targetIconBox}>
              <Ionicons name="flag" size={20} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.targetTitle}>Sua Meta de Peso (kg)</Text>
              <TextInput style={[styles.targetInput, webOutline]} placeholder="Ex: 70.0" placeholderTextColor="#555" keyboardType="decimal-pad" maxLength={5} value={state.metaPeso} onChangeText={actions.formatarMetaPeso} keyboardAppearance="dark" />
            </View>
          </View>
        </View>

        <Botao
          title="Atualizar Perfil"
          variant="primary"
          size="lg"
          loading={state.salvando}
          onPress={actions.handleSalvar}
          iconLeft={<Ionicons name="checkmark-circle-outline" size={20} color={theme.colors.primary} />}
          style={{ marginTop: 8 }}
        />

        <PrivacidadeContaSection navigation={navigation} />
      </ScrollView>

      <FeedbackModal
        visible={Boolean(state.modalSucessoVisivel)}
        variant="success"
        title="Perfil salvo com sucesso!"
        message="Suas informações e localização foram atualizadas no MatchTrainer."
        confirmText="CONTINUAR"
        onConfirm={() => { actions.fecharModalSucesso(); actions.voltar(); }}
      />
      <FeedbackModal
        visible={state.feedback.visible}
        variant={state.feedback.variant}
        title={state.feedback.title}
        message={state.feedback.message}
        confirmText="ENTENDI"
        onConfirm={actions.closeFeedback}
      />
    </KeyboardAvoidingView>
  );
}
