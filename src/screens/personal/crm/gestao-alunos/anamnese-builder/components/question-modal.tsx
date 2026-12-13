import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  TextInput as RNTextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, TextInput } from "../../../../../../components/ui/text";
import { theme } from "../../../../../../theme/theme";
import { styles } from "../styles";
import { TipoPergunta, TIPOS_PERGUNTA } from "../types";

type CampoOpcao = React.ComponentRef<typeof RNTextInput>;

interface QuestionModalProps {
  visible: boolean;
  editingId: string | null;
  newQuestionText: string;
  setNewQuestionText: (val: string) => void;
  newQuestionType: TipoPergunta;
  setNewQuestionType: (val: TipoPergunta) => void;
  newQuestionOptions: string[];
  isRequired: boolean;
  setIsRequired: (val: boolean) => void;
  opcaoRefs: React.MutableRefObject<(CampoOpcao | null)[]>;
  onClose: () => void;
  onUpdateOption: (index: number, value: string) => void;
  onAddOption: () => void;
  onRemoveOption: (index: number) => void;
  onConfirm: () => void;
}

export function QuestionModal({
  visible,
  editingId,
  newQuestionText,
  setNewQuestionText,
  newQuestionType,
  setNewQuestionType,
  newQuestionOptions,
  isRequired,
  setIsRequired,
  opcaoRefs,
  onClose,
  onUpdateOption,
  onAddOption,
  onRemoveOption,
  onConfirm,
}: QuestionModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={styles.modalContent}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingId ? "Editar Pergunta" : "Adicionar Pergunta"}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Feather name="x" size={24} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.inputLabel}>Escreva a pergunta</Text>
            <TextInput
              style={styles.modalInput}
              value={newQuestionText}
              onChangeText={setNewQuestionText}
              placeholder="Ex: Você possui alguma lesão ou restrição médica?"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              blurOnSubmit={false}
            />

            <Text style={styles.inputLabel}>Tipo de resposta</Text>
            <View style={styles.typeSelectorRow}>
              {TIPOS_PERGUNTA.map((tipo) => {
                const ativo = newQuestionType === tipo.valor;
                return (
                  <TouchableOpacity
                    key={tipo.valor}
                    style={[styles.typeCard, ativo && styles.typeCardActive]}
                    onPress={() => setNewQuestionType(tipo.valor)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.typeIconBox, ativo && styles.typeIconBoxActive]}>
                      <MaterialCommunityIcons
                        name={tipo.icone}
                        size={20}
                        color={ativo ? theme.colors.primary : theme.colors.textSecondary}
                      />
                    </View>
                    <Text style={[styles.typeCardTitle, ativo && styles.typeCardTitleActive]} numberOfLines={1}>
                      {tipo.label}
                    </Text>
                    <Text style={styles.typeCardDesc} numberOfLines={1}>
                      {tipo.descricao}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {newQuestionType === "booleano" ? (
              <View style={styles.boolPreviewRow}>
                <View style={styles.boolPreviewChip}>
                  <Ionicons name="checkmark-circle" size={14} color={theme.colors.success} />
                  <Text style={[styles.boolPreviewText, { color: theme.colors.success }]}>Sim</Text>
                </View>
                <View style={styles.boolPreviewChip}>
                  <Ionicons name="close-circle" size={14} color={theme.colors.danger} />
                  <Text style={[styles.boolPreviewText, { color: theme.colors.danger }]}>Não</Text>
                </View>
              </View>
            ) : null}

            {newQuestionType === "multipla" ? (
              <View style={styles.optionsEditor}>
                <View style={styles.optionsEditorHeader}>
                  <Text style={styles.inputLabelInline}>Alternativas</Text>
                  <Text style={styles.optionsCount}>
                    {newQuestionOptions.filter((op) => op.trim()).length} preenchidas
                  </Text>
                </View>
                {newQuestionOptions.map((opcao, index) => (
                  <View key={index} style={styles.optionEditRow}>
                    <View style={styles.optionLetter}>
                      <Text style={styles.optionLetterText}>{String.fromCharCode(65 + (index % 26))}</Text>
                    </View>
                    <TextInput
                      ref={(el: CampoOpcao | null) => {
                        opcaoRefs.current[index] = el;
                      }}
                      style={styles.optionInput}
                      value={opcao}
                      onChangeText={(valor) => onUpdateOption(index, valor)}
                      placeholder={`Alternativa ${index + 1}`}
                      placeholderTextColor={theme.colors.textMuted}
                      returnKeyType={index === newQuestionOptions.length - 1 ? "next" : "done"}
                      blurOnSubmit={false}
                      onSubmitEditing={() => {
                        if (index === newQuestionOptions.length - 1 && opcao.trim()) onAddOption();
                        else opcaoRefs.current[index + 1]?.focus();
                      }}
                    />
                    <TouchableOpacity
                      style={styles.optionRemoveBtn}
                      onPress={() => onRemoveOption(index)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather name="x" size={16} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.btnAddOption} onPress={onAddOption} activeOpacity={0.8}>
                  <Feather name="plus" size={15} color={theme.colors.primary} />
                  <Text style={styles.btnAddOptionText}>Adicionar alternativa</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <TouchableOpacity style={styles.switchRow} onPress={() => setIsRequired(!isRequired)} activeOpacity={0.8}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.switchLabel}>Resposta obrigatória</Text>
                <Text style={styles.switchDesc}>O aluno só envia após responder esta pergunta.</Text>
              </View>
              <View style={[styles.checkbox, isRequired && styles.checkboxActive]}>
                {isRequired ? <Feather name="check" size={14} color="#000" /> : null}
              </View>
            </TouchableOpacity>

            <View style={styles.modalActionsRow}>
              <TouchableOpacity style={styles.btnModalCancel} onPress={onClose} activeOpacity={0.8}>
                <Text style={styles.btnModalCancelText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.btnConfirmAdd} onPress={onConfirm} activeOpacity={0.8}>
                <Feather name={editingId ? "check" : "plus"} size={16} color={theme.colors.primary} />
                <Text style={styles.btnConfirmAddText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {editingId ? "Salvar alterações" : "Adicionar"}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
