import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  TextInput as RNTextInput,
} from "react-native";
import { Text, TextInput } from "../../../../components/ui/text";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../../../services/supabase";
import { theme } from "../../../../theme/theme";
import { getSafeBottomPadding } from "../../../../utils/responsive";

type TipoPergunta = "texto" | "booleano" | "multipla";

const TIPOS_PERGUNTA: {
  valor: TipoPergunta;
  label: string;
  descricao: string;
  icone: keyof typeof MaterialCommunityIcons.glyphMap;
}[] = [
  { valor: "texto", label: "Texto livre", descricao: "Resposta aberta", icone: "text" },
  { valor: "booleano", label: "Sim / Não", descricao: "Escolha rápida", icone: "toggle-switch-outline" },
  { valor: "multipla", label: "Opções", descricao: "Lista de alternativas", icone: "format-list-checks" },
];

const infoDoTipo = (tipo: string) => TIPOS_PERGUNTA.find((item) => item.valor === tipo) || TIPOS_PERGUNTA[0];

const OPCOES_INICIAIS = ["", ""];

type CampoOpcao = React.ComponentRef<typeof RNTextInput>;

export function AnamneseBuilder({ route, navigation }: any) {
  const insets = useSafeAreaInsets();
  const conexaoIdTarget = route?.params?.conexaoIdTarget;

  const [title, setTitle] = useState("Questionário Inicial VIP");
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [templateId, setTemplateId] = useState<string | null>(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalSucessoVisivel, setModalSucessoVisivel] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionType, setNewQuestionType] = useState<TipoPergunta>("texto");
  const [newQuestionOptions, setNewQuestionOptions] = useState<string[]>(OPCOES_INICIAIS);
  const [isRequired, setIsRequired] = useState(true);
  const opcaoRefs = useRef<(CampoOpcao | null)[]>([]);
  const focarOpcaoRef = useRef<number | null>(null);

  useEffect(() => {
    const carregarTemplate = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const { data } = await supabase
          .from("anamnesis_templates")
          .select("*")
          .eq("personal_id", session.user.id)
          .single();

        if (data) {
          setTemplateId(data.id);
          setTitle(data.title || "Questionário Inicial VIP");
          setQuestions(data.questions || []);
        }
      } catch {
        console.log("Nenhum template encontrado, criará um novo.");
      }
    };
    carregarTemplate();
  }, []);

  useEffect(() => {
    if (focarOpcaoRef.current === null) return;
    const alvo = opcaoRefs.current[focarOpcaoRef.current];
    focarOpcaoRef.current = null;
    alvo?.focus();
  }, [newQuestionOptions.length]);

  const resetarFormulario = () => {
    setEditingId(null);
    setNewQuestionText("");
    setNewQuestionType("texto");
    setNewQuestionOptions(OPCOES_INICIAIS);
    setIsRequired(true);
  };

  const abrirNovaPergunta = () => {
    resetarFormulario();
    setModalVisible(true);
  };

  const abrirEdicao = (q: any) => {
    setEditingId(q.id);
    setNewQuestionText(q.pergunta || "");
    setNewQuestionType((q.tipo === "sim_nao" ? "booleano" : q.tipo) || "texto");
    const opcoes = Array.isArray(q.opcoes) && q.opcoes.length > 0 ? [...q.opcoes] : OPCOES_INICIAIS;
    setNewQuestionOptions(opcoes.length >= 2 ? opcoes : [...opcoes, ""]);
    setIsRequired(q.obrigatorio !== false);
    setModalVisible(true);
  };

  const fecharModal = () => {
    setModalVisible(false);
    resetarFormulario();
  };

  const atualizarOpcao = (index: number, valor: string) => {
    setNewQuestionOptions((prev) => prev.map((op, i) => (i === index ? valor : op)));
  };

  const adicionarOpcao = () => {
    focarOpcaoRef.current = newQuestionOptions.length;
    setNewQuestionOptions((prev) => [...prev, ""]);
  };

  const removerOpcao = (index: number) => {
    setNewQuestionOptions((prev) => (prev.length <= 1 ? [""] : prev.filter((_, i) => i !== index)));
  };

  const handleAddQuestion = () => {
    if (newQuestionText.trim() === "") {
      Alert.alert("Atenção", "Digite a pergunta antes de adicionar.");
      return;
    }
    const opcoesValidas = newQuestionOptions.map((op) => op.trim()).filter(Boolean);
    if (newQuestionType === "multipla" && opcoesValidas.length < 2) {
      Alert.alert("Atenção", "Adicione pelo menos duas alternativas para perguntas de opções.");
      return;
    }
    const dados = {
      pergunta: newQuestionText.trim(),
      tipo: newQuestionType,
      obrigatorio: isRequired,
      opcoes: newQuestionType === "multipla" ? opcoesValidas : [],
    };
    if (editingId) {
      setQuestions((prev) => prev.map((q) => (q.id === editingId ? { ...q, ...dados } : q)));
    } else {
      setQuestions((prev) => [...prev, { id: Date.now().toString(), ...dados }]);
    }
    fecharModal();
  };

  const moverPergunta = (index: number, direcao: -1 | 1) => {
    const destino = index + direcao;
    if (destino < 0 || destino >= questions.length) return;
    setQuestions((prev) => {
      const copia = [...prev];
      [copia[index], copia[destino]] = [copia[destino], copia[index]];
      return copia;
    });
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const confirmarRemocao = (q: any) => {
    Alert.alert("Excluir pergunta?", `"${q.pergunta}" será removida do formulário.`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => removeQuestion(q.id) },
    ]);
  };

  const enviarParaOAluno = async () => {
    if (questions.length === 0) return Alert.alert("Atenção", "Adicione pelo menos uma pergunta.");
    
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      if (templateId) {
        await supabase.from("anamnesis_templates").update({ title, questions }).eq("id", templateId);
      } else {
        await supabase.from("anamnesis_templates").insert([{ personal_id: session.user.id, title, questions }]);
      }

      if (conexaoIdTarget) {
        
        const payloadQuestionario = {
          conexao_id: conexaoIdTarget,
          titulo: title,
          descricao: "Seu treinador enviou um questionário. Por favor, responda para alinhar seu planejamento.",
          perguntas: questions,
          status: "pendente"
        };

        const { data: existente } = await supabase
          .from("questionarios")
          .select("id")
          .eq("conexao_id", conexaoIdTarget)
          .eq("status", "pendente")
          .maybeSingle();

        let erroNoEnvio = null;

        if (existente) {
          const { error } = await supabase
            .from("questionarios")
            .update(payloadQuestionario)
            .eq("id", existente.id);
          erroNoEnvio = error;
        } else {
          const { error } = await supabase
            .from("questionarios")
            .insert([payloadQuestionario]);
          erroNoEnvio = error;
        }

        if (erroNoEnvio) {
          console.log("Erro ao salvar no banco:", erroNoEnvio);
          throw erroNoEnvio;
        }
        
        setModalSucessoVisivel(true);
      } else {
        Alert.alert("Aviso", "O modelo foi salvo, mas não conseguimos identificar o aluno. Volte à ficha e tente novamente.");
      }
    } catch (error) {
      console.log("CATCH ERRO:", error);
      Alert.alert("Erro", "Falha ao enviar anamnese. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const totalObrigatorias = questions.filter((q) => q.obrigatorio).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="chevron-left" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configurar Anamnese</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.titleSection}>
          <Text style={styles.sectionLabel}>Nome do Formulário</Text>
          <TextInput
            style={styles.titleInput}
            value={title}
            onChangeText={setTitle}
            placeholder="Ex: Avaliação Inicial"
            placeholderTextColor={theme.colors.textMuted}
          />
          <Text style={styles.subtitleDesc}>Este será o formulário que o aluno precisará preencher.</Text>
        </View>

        <View style={styles.questionsHeader}>
          <Text style={styles.sectionLabelInline}>Perguntas</Text>
          <View style={styles.counterPill}>
            <Text style={styles.counterPillText}>
              {questions.length} {questions.length === 1 ? "pergunta" : "perguntas"}
              {totalObrigatorias > 0 ? ` · ${totalObrigatorias} obrigatória${totalObrigatorias === 1 ? "" : "s"}` : ""}
            </Text>
          </View>
        </View>

        {questions.length === 0 ? (
          <TouchableOpacity style={styles.emptyState} onPress={abrirNovaPergunta} activeOpacity={0.8}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={44} color={theme.colors.borderLight} />
            <Text style={styles.emptyStateTitle}>Nenhuma pergunta criada</Text>
            <Text style={styles.emptyStateDesc}>Monte seu questionário para entender as restrições do seu aluno.</Text>
            <View style={styles.emptyStateCta}>
              <Feather name="plus" size={14} color={theme.colors.primary} />
              <Text style={styles.emptyStateCtaText}>Criar primeira pergunta</Text>
            </View>
          </TouchableOpacity>
        ) : (
          questions.map((q, index) => {
            const tipo = infoDoTipo(q.tipo === "sim_nao" ? "booleano" : q.tipo);
            const primeira = index === 0;
            const ultima = index === questions.length - 1;
            return (
              <View key={q.id} style={styles.questionCard}>
                <TouchableOpacity activeOpacity={0.85} onPress={() => abrirEdicao(q)}>
                  <View style={styles.questionHeader}>
                    <View style={styles.questionIndex}>
                      <Text style={styles.questionIndexText}>{index + 1}</Text>
                    </View>
                    <View style={styles.questionTypePill}>
                      <MaterialCommunityIcons name={tipo.icone} size={12} color={theme.colors.primary} />
                      <Text style={styles.questionTypeText}>{tipo.label}</Text>
                    </View>
                    {q.obrigatorio ? <Text style={styles.requiredTag}>Obrigatória</Text> : null}
                  </View>
                  <Text style={styles.questionText}>{q.pergunta}</Text>
                  {q.tipo === "multipla" && Array.isArray(q.opcoes) && q.opcoes.length > 0 ? (
                    <View style={styles.optionsPreviewRow}>
                      {q.opcoes.map((op: string, idx: number) => (
                        <View key={idx} style={styles.optionPill}>
                          <Text style={styles.optionPillText}>{op}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </TouchableOpacity>

                <View style={styles.cardActions}>
                  <View style={styles.reorderGroup}>
                    <TouchableOpacity
                      style={[styles.actionBtn, primeira && styles.actionBtnDisabled]}
                      onPress={() => moverPergunta(index, -1)}
                      disabled={primeira}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Feather name="arrow-up" size={16} color={primeira ? theme.colors.textMuted : theme.colors.textBody} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, ultima && styles.actionBtnDisabled]}
                      onPress={() => moverPergunta(index, 1)}
                      disabled={ultima}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Feather name="arrow-down" size={16} color={ultima ? theme.colors.textMuted : theme.colors.textBody} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.reorderGroup}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => abrirEdicao(q)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                      <Feather name="edit-2" size={15} color={theme.colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.actionBtnDanger]}
                      onPress={() => confirmarRemocao(q)}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Feather name="trash-2" size={15} color={theme.colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: getSafeBottomPadding(insets.bottom, 14) }]}>
        <TouchableOpacity style={styles.btnAddQuestion} onPress={abrirNovaPergunta} activeOpacity={0.82}>
          <Feather name="plus" size={16} color={theme.colors.primary} />
          <Text
            style={styles.btnAddQuestionText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Nova Pergunta
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnSave} onPress={enviarParaOAluno} disabled={loading} activeOpacity={0.82}>
          <Text
            style={styles.btnSaveText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {loading ? "ENVIANDO..." : "ENVIAR ANAMNESE"}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={modalSucessoVisivel} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#0A0A0C", borderRadius: 24, padding: 30, alignItems: "center", borderWidth: 1, borderColor: "#00E676" }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(0, 230, 118, 0.1)", justifyContent: "center", alignItems: "center", marginBottom: 20, borderWidth: 1, borderColor: "#00E676" }}>
              <Ionicons name="checkmark-done" size={40} color="#00E676" />
            </View>
            <Text style={{ fontSize: 22, fontWeight: "900", color: "#FFF", textAlign: "center", marginBottom: 10 }}>Anamnese Enviada!</Text>
            <Text style={{ fontSize: 14, color: "#AAA", textAlign: "center", marginBottom: 25, lineHeight: 22 }}>
              O questionário foi disponibilizado com sucesso na tela inicial do seu aluno.
            </Text>
            <TouchableOpacity style={styles.btnVoltarFicha} onPress={() => { setModalSucessoVisivel(false); navigation.goBack(); }} activeOpacity={0.8}>
              <Text style={styles.btnVoltarFichaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Voltar à Ficha
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={fecharModal}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingId ? "Editar Pergunta" : "Adicionar Pergunta"}</Text>
              <TouchableOpacity onPress={fecharModal} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Feather name="x" size={24} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Escreva a pergunta</Text>
              <TextInput
                style={styles.modalInput}
                value={newQuestionText}
                onChangeText={setNewQuestionText}
                placeholder="Ex: Você possui alguma lesão?"
                placeholderTextColor={theme.colors.textMuted}
                multiline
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
                        onChangeText={(valor) => atualizarOpcao(index, valor)}
                        placeholder={`Alternativa ${index + 1}`}
                        placeholderTextColor={theme.colors.textMuted}
                        returnKeyType={index === newQuestionOptions.length - 1 ? "next" : "done"}
                        blurOnSubmit={false}
                        onSubmitEditing={() => {
                          if (index === newQuestionOptions.length - 1 && opcao.trim()) adicionarOpcao();
                          else opcaoRefs.current[index + 1]?.focus();
                        }}
                      />
                      <TouchableOpacity
                        style={styles.optionRemoveBtn}
                        onPress={() => removerOpcao(index)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="x" size={16} color={theme.colors.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  ))}
                  <TouchableOpacity style={styles.btnAddOption} onPress={adicionarOpcao} activeOpacity={0.8}>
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
                  {isRequired && <Feather name="check" size={14} color="#000" />}
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.btnConfirmAdd} onPress={handleAddQuestion} activeOpacity={0.8}>
                <Feather name={editingId ? "check" : "plus"} size={16} color={theme.colors.primary} />
                <Text style={styles.btnConfirmAddText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {editingId ? "Salvar alterações" : "Adicionar ao formulário"}
                </Text>
              </TouchableOpacity>
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: Platform.OS === "ios" ? 60 : 40, paddingBottom: 20, paddingHorizontal: 20, borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.colors.surfaceLight, justifyContent: "center", alignItems: "center" },
  headerTitle: { color: theme.colors.text, fontSize: 16, fontFamily: theme.fonts.title, textTransform: "uppercase" },
  scrollContent: { padding: 20, paddingBottom: 120 },
  titleSection: { marginBottom: 28 },
  sectionLabel: { color: theme.colors.text, fontSize: 15, fontWeight: "900", marginBottom: 12 },
  sectionLabelInline: { color: theme.colors.text, fontSize: 15, fontWeight: "900" },
  titleInput: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.borderLight, color: theme.colors.text, fontSize: 16, borderRadius: 12, padding: 15, fontWeight: "bold" },
  subtitleDesc: { color: theme.colors.textMuted, fontSize: 12, marginTop: 8 },
  questionsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10 },
  counterPill: { backgroundColor: theme.colors.surfaceLight, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: theme.colors.border, flexShrink: 1 },
  counterPillText: { color: theme.colors.textSecondary, fontSize: 11, fontWeight: "700" },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 36, backgroundColor: theme.colors.surface, borderRadius: 16, borderStyle: "dashed", borderWidth: 1, borderColor: theme.colors.border },
  emptyStateTitle: { color: theme.colors.textSecondary, fontSize: 16, fontWeight: "bold", marginTop: 12 },
  emptyStateDesc: { color: theme.colors.textMuted, fontSize: 12, textAlign: "center", paddingHorizontal: 40, marginTop: 6 },
  emptyStateCta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.primaryBorder },
  emptyStateCtaText: { color: theme.colors.primary, fontSize: 12, fontWeight: "800" },
  questionCard: { backgroundColor: theme.colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: theme.colors.border },
  questionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  questionIndex: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.colors.primaryLight, justifyContent: "center", alignItems: "center" },
  questionIndexText: { color: theme.colors.primary, fontSize: 11, fontWeight: "900" },
  questionTypePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,107,0,0.08)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  questionTypeText: { color: theme.colors.primary, fontSize: 10, fontWeight: "bold", textTransform: "uppercase" },
  requiredTag: { marginLeft: "auto", color: theme.colors.textSecondary, fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  questionText: { color: theme.colors.text, fontSize: 15, fontWeight: "700", lineHeight: 21 },
  optionsPreviewRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  optionPill: { backgroundColor: theme.colors.surfaceLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.borderLight },
  optionPillText: { color: theme.colors.textSecondary, fontSize: 11 },
  cardActions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)" },
  reorderGroup: { flexDirection: "row", gap: 8 },
  actionBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border, justifyContent: "center", alignItems: "center" },
  actionBtnDisabled: { opacity: 0.4 },
  actionBtnDanger: { backgroundColor: theme.colors.dangerLight, borderColor: "rgba(255,59,48,0.25)" },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderColor: theme.colors.borderLight,
    gap: 10,
  },
  btnAddQuestion: {
    flex: 1,
    minWidth: 0,
    height: 44,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: theme.colors.primary,
    paddingHorizontal: 10,
    gap: 6,
    overflow: "hidden",
    shadowColor: "transparent",
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  btnAddQuestionText: {
    color: theme.colors.primary,
    fontSize: 12.5,
    fontWeight: "800",
    flexShrink: 1,
  },
  btnSave: {
    flex: 1,
    minWidth: 0,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#00E676",
    paddingHorizontal: 10,
    overflow: "hidden",
    shadowColor: "transparent",
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  btnSaveText: {
    color: "#00E676",
    fontSize: 12.5,
    fontWeight: "900",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    flexShrink: 1,
    textAlign: "center",
  },
  btnVoltarFicha: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#00E676",
    width: "100%",
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "transparent",
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  btnVoltarFichaText: {
    color: "#00E676",
    fontSize: 13.5,
    fontWeight: "900",
    textTransform: "uppercase",
    flexShrink: 1,
  },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: theme.colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingTop: 12, paddingBottom: Platform.OS === "ios" ? 40 : 24, maxHeight: "92%" },
  modalHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: theme.colors.borderLight, marginBottom: 14 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: theme.colors.text, fontSize: 18, fontWeight: "900" },
  inputLabel: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: "bold", marginBottom: 8 },
  inputLabelInline: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: "bold" },
  modalInput: { backgroundColor: theme.colors.surfaceLight, color: theme.colors.text, fontSize: 15, borderRadius: 12, padding: 16, minHeight: 56, marginBottom: 20, borderWidth: 1, borderColor: theme.colors.borderLight, textAlignVertical: "top" },
  typeSelectorRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  typeCard: { flex: 1, minWidth: 0, alignItems: "center", paddingVertical: 12, paddingHorizontal: 6, borderRadius: 14, backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.borderLight },
  typeCardActive: { backgroundColor: "rgba(255,107,0,0.08)", borderColor: theme.colors.primary },
  typeIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.04)", justifyContent: "center", alignItems: "center", marginBottom: 8 },
  typeIconBoxActive: { backgroundColor: theme.colors.primaryLight },
  typeCardTitle: { color: theme.colors.textSecondary, fontSize: 12, fontWeight: "800" },
  typeCardTitleActive: { color: theme.colors.primary },
  typeCardDesc: { color: theme.colors.textMuted, fontSize: 10, marginTop: 2 },
  boolPreviewRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  boolPreviewChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: theme.colors.surfaceLight, borderWidth: 1, borderColor: theme.colors.border },
  boolPreviewText: { fontSize: 12, fontWeight: "800" },
  optionsEditor: { marginBottom: 16 },
  optionsEditorHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  optionsCount: { color: theme.colors.textMuted, fontSize: 11, fontWeight: "700" },
  optionEditRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8, backgroundColor: theme.colors.surfaceLight, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.borderLight, paddingLeft: 8, paddingRight: 10 },
  optionLetter: { width: 24, height: 24, borderRadius: 7, backgroundColor: theme.colors.primaryLight, justifyContent: "center", alignItems: "center" },
  optionLetterText: { color: theme.colors.primary, fontSize: 11, fontWeight: "900" },
  optionInput: { flex: 1, minWidth: 0, color: theme.colors.text, fontSize: 14, paddingVertical: 12 },
  optionRemoveBtn: { width: 28, height: 28, borderRadius: 14, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(255,255,255,0.04)" },
  btnAddOption: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: theme.colors.primaryBorder },
  btnAddOptionText: { color: theme.colors.primary, fontSize: 13, fontWeight: "800" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingVertical: 15, borderTopWidth: 1, borderColor: theme.colors.borderLight, marginBottom: 20 },
  switchLabel: { color: theme.colors.text, fontSize: 14, fontWeight: "600" },
  switchDesc: { color: theme.colors.textMuted, fontSize: 11, marginTop: 2 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: theme.colors.textMuted, justifyContent: "center", alignItems: "center" },
  checkboxActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  btnConfirmAdd: { flexDirection: "row", gap: 8, backgroundColor: "transparent", borderWidth: 1.5, borderColor: theme.colors.primary, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  btnConfirmAddText: { color: theme.colors.primary, fontSize: 13.5, fontWeight: "900", textTransform: "uppercase", flexShrink: 1 },
});
