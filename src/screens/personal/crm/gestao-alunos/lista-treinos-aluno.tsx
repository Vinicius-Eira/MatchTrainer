import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../../../../components/ui/text";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { FeedbackModal, FeedbackModalVariant } from "../../../../components/ui/feedback-modal";
import { supabase } from "../../../../services/supabase";
import { moderateScale, scale, verticalScale, safeBottomSpace, safeTopSpace } from "../../../../utils/responsive";

const MATCH_COLORS = {
  bg: "#040406",
  primary: "#FF6B00",
  primaryGlow: "rgba(255, 107, 0, 0.14)",
  surface: "#0B0B11",
  surfaceElevated: "#11111A",
  border: "#1F1F2E",
  borderLight: "#2D2D40",
  text: "#FFFFFF",
  textMuted: "#A1A1AA",
  textDim: "#646474",
  danger: "#FF453A",
  dangerGlow: "rgba(255, 69, 58, 0.14)",
};

interface Treino {
  id: string;
  name: string;
  objective: string;
  created_at: string;
  status: string;
}

interface ListaTreinosAlunoProps {
  route: any;
  navigation: any;
}

interface ModalState {
  visible: boolean;
  variant: FeedbackModalVariant;
  kicker?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
}

export function ListaTreinosAluno({ route, navigation }: ListaTreinosAlunoProps) {
  const { alunoId, alunoNome } = route?.params || {};
  const [treinos, setTreinos] = useState<Treino[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modal, setModal] = useState<ModalState>({
    visible: false,
    variant: "warning",
    title: "",
    message: "",
  });

  const isMountedRef = useRef(true);
  const modalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (modalTimerRef.current) {
        clearTimeout(modalTimerRef.current);
        modalTimerRef.current = null;
      }
    };
  }, []);

  const closeModal = useCallback(() => setModal((prev) => ({ ...prev, visible: false })), []);
  const openModal = useCallback((cfg: Omit<ModalState, "visible">) => {
    if (!isMountedRef.current) return;
    setModal({ ...cfg, visible: true });
  }, []);

  const openModalDelayed = useCallback((cfg: Omit<ModalState, "visible">) => {
    if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
    modalTimerRef.current = setTimeout(() => {
      modalTimerRef.current = null;
      if (isMountedRef.current) {
        setModal({ ...cfg, visible: true });
      }
    }, 220);
  }, []);

  const carregarTreinos = useCallback(async () => {
    if (!alunoId) {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
      return;
    }
    try {
      const { data, error } = await supabase
        .from("training_programs")
        .select("*")
        .eq("student_id", alunoId)
        .eq("is_template", false)
        .neq("status", "arquivado")
        .order("created_at", { ascending: false });

      if (!isMountedRef.current) return;
      if (error) throw error;
      setTreinos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log("Erro ao buscar treinos:", error);
      openModal({
        variant: "danger",
        title: "Erro ao Carregar",
        message: "Não foi possível carregar as fichas deste aluno.",
        onConfirm: closeModal,
      });
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [alunoId, openModal, closeModal]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      carregarTreinos();
    });
    return unsubscribe;
  }, [navigation, carregarTreinos]);

  const onRefresh = () => {
    setRefreshing(true);
    carregarTreinos();
  };

  const arquivarTreino = (id: string, nomeFicha: string) => {
    openModal({
      variant: "warning",
      kicker: "ARQUIVAR FICHA",
      title: `Arquivar "${nomeFicha}"?`,
      message: "A ficha sairá da lista ativa e ficará salva no histórico do aluno.",
      cancelText: "Cancelar",
      confirmText: "Arquivar",
      onConfirm: async () => {
        closeModal();
        setLoading(true);
        try {
          const { error } = await supabase.from("training_programs").update({ status: "arquivado" }).eq("id", id);
          if (!isMountedRef.current) return;

          if (error) {
            setLoading(false);
            openModalDelayed({
              variant: "danger",
              title: "Erro ao Arquivar",
              message: "Não foi possível arquivar esta ficha agora.",
              onConfirm: closeModal,
            });
          } else {
            carregarTreinos();
          }
        } catch {
          if (!isMountedRef.current) return;
          setLoading(false);
          openModalDelayed({
            variant: "danger",
            title: "Erro ao Arquivar",
            message: "Não foi possível arquivar esta ficha agora.",
            onConfirm: closeModal,
          });
        }
      },
    });
  };

  const deletarTreino = (id: string, nomeFicha: string) => {
    openModal({
      variant: "danger",
      kicker: "EXCLUSÃO PERMANENTE",
      title: `Excluir "${nomeFicha}"?`,
      message: "Esta ação apagará a ficha definitivamente e não poderá ser desfeita.",
      cancelText: "Cancelar",
      confirmText: "Excluir",
      onConfirm: async () => {
        closeModal();
        setLoading(true);
        try {
          const { error } = await supabase.from("training_programs").delete().eq("id", id);
          if (!isMountedRef.current) return;

          if (error) {
            setLoading(false);
            openModalDelayed({
              variant: "danger",
              title: "Erro ao Excluir",
              message: "Não foi possível excluir esta ficha agora.",
              onConfirm: closeModal,
            });
          } else {
            carregarTreinos();
          }
        } catch {
          if (!isMountedRef.current) return;
          setLoading(false);
          openModalDelayed({
            variant: "danger",
            title: "Erro ao Excluir",
            message: "Não foi possível excluir esta ficha agora.",
            onConfirm: closeModal,
          });
        }
      },
    });
  };

  const renderItem = ({ item }: { item: Treino }) => {
    const parsedDate = item?.created_at ? new Date(item.created_at) : null;
    const dataCriacao = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toLocaleDateString("pt-BR") : "--";
    const nomeFicha = item?.name || "Ficha de Treino";

    return (
      <TouchableOpacity
        style={styles.cardTreino}
        activeOpacity={0.78}
        onPress={() => navigation.navigate("WorkoutCreator", { programIdToEdit: item.id, alunoId, alunoNome })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconGlowBox}>
            <MaterialCommunityIcons name="dumbbell" size={21} color={MATCH_COLORS.primary} />
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.treinoTitle} numberOfLines={1}>
              {nomeFicha}
            </Text>
            <Text style={styles.treinoObjective} numberOfLines={1}>
              {item.objective ? item.objective.toUpperCase() : "TREINAMENTO GERAL"}
            </Text>
          </View>
          <View style={styles.btnEditarIcon}>
            <Feather name="chevron-right" size={20} color={MATCH_COLORS.textDim} />
          </View>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.cardFooter}>
          <View style={styles.dateWrapper}>
            <Feather name="calendar" size={14} color={MATCH_COLORS.textMuted} />
            <Text style={styles.treinoDate}>{dataCriacao}</Text>
          </View>

          <View style={styles.footerActions}>
            <TouchableOpacity
              style={styles.btnArquivar}
              activeOpacity={0.75}
              onPress={() => arquivarTreino(item.id, nomeFicha)}
            >
              <Feather name="archive" size={14} color={MATCH_COLORS.textMuted} />
              <Text style={styles.btnArquivarText}>Arquivar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnDeletar}
              activeOpacity={0.75}
              onPress={() => deletarTreino(item.id, nomeFicha)}
            >
              <Feather name="trash-2" size={15} color={MATCH_COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {Platform.OS === "ios" ? (
        <BlurView intensity={45} tint="dark" style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.8}>
            <Feather name="arrow-left" size={21} color={MATCH_COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerTextCenter}>
            <Text style={styles.headerSubtitle}>GERENCIAR ALUNO</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {alunoNome || "Aluno"}
            </Text>
          </View>

          <View style={{ width: scale(40) }} />
        </BlurView>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton} activeOpacity={0.8}>
            <Feather name="arrow-left" size={21} color={MATCH_COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerTextCenter}>
            <Text style={styles.headerSubtitle}>GERENCIAR ALUNO</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {alunoNome || "Aluno"}
            </Text>
          </View>

          <View style={{ width: scale(40) }} />
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={MATCH_COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={treinos}
          keyExtractor={(item, idx) => String(item?.id || `treino-${idx}`)}
          renderItem={renderItem}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={MATCH_COLORS.primary}
              colors={[MATCH_COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <MaterialCommunityIcons name="text-box-remove-outline" size={36} color={MATCH_COLORS.textDim} />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma Ficha Ativa</Text>
              <Text style={styles.emptyText}>
                O campo está livre. Crie o primeiro planejamento para iniciar a evolução do aluno.
              </Text>
            </View>
          }
        />
      )}

      <View style={styles.floatingContainer}>
        <TouchableOpacity
          style={styles.btnNeonGhost}
          onPress={() => navigation.navigate("WorkoutCreator", { alunoId, alunoNome })}
          activeOpacity={0.84}
        >
          <Feather name="plus" size={20} color={MATCH_COLORS.primary} />
          <Text style={styles.btnNeonGhostText}>CRIAR NOVA FICHA</Text>
        </TouchableOpacity>
      </View>

      <FeedbackModal
        visible={modal.visible}
        variant={modal.variant}
        kicker={modal.kicker}
        title={modal.title}
        message={modal.message}
        confirmText={modal.confirmText}
        cancelText={modal.cancelText}
        onConfirm={modal.onConfirm || closeModal}
        onCancel={closeModal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: MATCH_COLORS.bg },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: scale(20),
    paddingTop: safeTopSpace(Platform.OS === "ios" ? verticalScale(58) : verticalScale(46)),
    paddingBottom: verticalScale(16),
    borderBottomWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.16)",
    backgroundColor: "rgba(7, 7, 12, 0.88)",
  },
  iconButton: {
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(12),
    backgroundColor: MATCH_COLORS.surfaceElevated,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: MATCH_COLORS.border,
  },
  headerTextCenter: { alignItems: "center", justifyContent: "center", flex: 1, paddingHorizontal: scale(10) },
  headerSubtitle: {
    color: MATCH_COLORS.primary,
    fontSize: moderateScale(10),
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.4,
    marginBottom: verticalScale(2),
  },
  headerTitle: { color: MATCH_COLORS.text, fontSize: moderateScale(16), fontWeight: "900", letterSpacing: 0.4 },
  listContent: { padding: scale(20), paddingTop: verticalScale(22), paddingBottom: verticalScale(130) },

  cardTreino: {
    backgroundColor: MATCH_COLORS.surface,
    borderRadius: moderateScale(20),
    padding: scale(18),
    marginBottom: verticalScale(14),
    borderWidth: 1,
    borderColor: MATCH_COLORS.border,
  },
  cardHeader: { flexDirection: "row", alignItems: "center" },
  iconGlowBox: {
    width: scale(46),
    height: scale(46),
    borderRadius: moderateScale(14),
    backgroundColor: MATCH_COLORS.primaryGlow,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
  },
  cardInfo: { flex: 1, marginLeft: scale(14), paddingRight: scale(8) },
  treinoTitle: {
    color: MATCH_COLORS.text,
    fontSize: moderateScale(15.5),
    fontWeight: "900",
    marginBottom: verticalScale(3),
  },
  treinoObjective: { color: MATCH_COLORS.textMuted, fontSize: moderateScale(11), fontWeight: "700", letterSpacing: 0.5 },
  btnEditarIcon: { width: scale(28), height: scale(28), justifyContent: "center", alignItems: "flex-end" },
  cardDivider: { height: 1, backgroundColor: MATCH_COLORS.border, marginVertical: verticalScale(14) },

  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dateWrapper: { flexDirection: "row", alignItems: "center", gap: scale(7) },
  treinoDate: { color: MATCH_COLORS.textMuted, fontSize: moderateScale(12), fontWeight: "600" },

  footerActions: { flexDirection: "row", gap: scale(8) },
  btnArquivar: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(6),
    paddingHorizontal: scale(13),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(11),
    backgroundColor: MATCH_COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: MATCH_COLORS.border,
  },
  btnArquivarText: { color: MATCH_COLORS.textMuted, fontSize: moderateScale(12), fontWeight: "800" },
  btnDeletar: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(8),
    borderRadius: moderateScale(11),
    backgroundColor: MATCH_COLORS.dangerGlow,
    borderWidth: 1.2,
    borderColor: "rgba(255, 69, 58, 0.45)",
  },

  emptyState: { alignItems: "center", marginTop: verticalScale(75) },
  emptyIconBg: {
    width: scale(72),
    height: scale(72),
    borderRadius: moderateScale(24),
    backgroundColor: MATCH_COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: verticalScale(18),
    borderWidth: 1,
    borderColor: MATCH_COLORS.borderLight,
  },
  emptyTitle: { color: MATCH_COLORS.text, fontSize: moderateScale(18), fontWeight: "900", marginBottom: verticalScale(8) },
  emptyText: {
    color: MATCH_COLORS.textMuted,
    fontSize: moderateScale(13.5),
    textAlign: "center",
    paddingHorizontal: scale(26),
    lineHeight: moderateScale(21),
  },

  floatingContainer: {
    position: "absolute",
    bottom: safeBottomSpace(Platform.OS === "ios" ? verticalScale(34) : verticalScale(24)),
    left: scale(20),
    right: scale(20),
  },
  btnNeonGhost: {
    flexDirection: "row",
    height: verticalScale(54),
    borderRadius: moderateScale(16),
    justifyContent: "center",
    alignItems: "center",
    gap: scale(9),
    backgroundColor: "rgba(10, 10, 15, 0.88)",
    borderWidth: 1.6,
    borderColor: MATCH_COLORS.primary,
    shadowColor: MATCH_COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 14,
  },
  btnNeonGhostText: {
    color: MATCH_COLORS.primary,
    fontSize: moderateScale(13.5),
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.9,
  },
});