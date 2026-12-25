import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../../../../components/ui/text";
import { FeedbackModal } from "../../../../components/ui/feedback-modal";
import { useDeleteAccount } from "../../../../hooks/use-delete-account";
import { moderateScale, scale, verticalScale } from "../../../../utils/responsive";

interface ExcluirContaPersonalProps {
  navigation: any;
}

export function ExcluirContaPersonal({ navigation }: ExcluirContaPersonalProps) {
  const deleteAccount = useDeleteAccount();

  return (
    <View style={s.wrap}>
      <Text style={s.kicker}>ZONA DE PERIGO</Text>
      <View style={s.card}>
        <TouchableOpacity style={s.row} onPress={deleteAccount.openDeleteModal} activeOpacity={0.78}>
          <View style={s.iconWrap}>
            <Ionicons name="trash-outline" size={17} color="#FF453A" />
          </View>
          <View style={s.rowTextWrap}>
            <Text style={s.rowTitle} numberOfLines={1}>
              Excluir Minha Conta
            </Text>
            <Text style={s.rowSub} numberOfLines={2}>
              Ação permanente e irreversível
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#52525B" />
        </TouchableOpacity>
      </View>

      <FeedbackModal
        visible={deleteAccount.showDeleteModal}
        variant="danger"
        title="Excluir sua conta?"
        message="Essa ação é permanente. Sua conta de login, perfil, fotos e arquivos, treinos, avaliações físicas, anamneses e mensagens serão apagados definitivamente. Só registros financeiros, comprovantes de consentimento e avaliações públicas ficam guardados sem qualquer identificação, por obrigação legal."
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
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    marginTop: verticalScale(28),
    paddingTop: verticalScale(20),
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  kicker: {
    color: "#71717A",
    fontSize: moderateScale(10.5),
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: verticalScale(10),
    marginLeft: scale(4),
  },
  card: {
    backgroundColor: "#0A0A0F",
    borderRadius: moderateScale(18),
    borderWidth: 1,
    borderColor: "rgba(255, 69, 58, 0.22)",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: verticalScale(56),
    gap: scale(12),
    paddingVertical: verticalScale(14),
    paddingHorizontal: scale(15),
  },
  iconWrap: {
    width: scale(36),
    height: scale(36),
    borderRadius: moderateScale(10),
    backgroundColor: "rgba(255, 69, 58, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(255, 69, 58, 0.24)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowTextWrap: { flex: 1, minWidth: 0 },
  rowTitle: { color: "#FF453A", fontSize: moderateScale(13.5), fontWeight: "700" },
  rowSub: { color: "#71717A", fontSize: moderateScale(11), marginTop: 2 },
});
