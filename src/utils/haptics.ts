import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

const suportaHaptico = Platform.OS === "ios" || Platform.OS === "android";

function executarSeguro(fn: () => Promise<void>) {
  if (!suportaHaptico) return;
  fn().catch(() => {});
}

export const tatil = {
  leve: () => executarSeguro(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medio: () => executarSeguro(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  selecao: () => executarSeguro(() => Haptics.selectionAsync()),
  sucesso: () => executarSeguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  aviso: () => executarSeguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  erro: () => executarSeguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
