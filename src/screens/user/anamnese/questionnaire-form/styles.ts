import { Platform, StyleSheet } from "react-native";
import { iosShadow } from "../../../../theme/shadows";
import { theme } from "../../../../theme/theme";
import { moderateScale, scale, verticalScale } from "../../../../utils/responsive";

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: verticalScale(14),
    paddingHorizontal: scale(20),
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.07)",
  },
  btnVoltar: {
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(12),
    backgroundColor: theme.colors.surfaceLight,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
    textAlign: "center",
    color: theme.colors.text,
    fontFamily: theme.fonts.title,
    fontSize: moderateScale(22),
    letterSpacing: 1,
    textTransform: "uppercase",
    paddingHorizontal: scale(8),
  },
  headerSpacer: {
    width: scale(40),
  },
  
  scrollContent: { padding: scale(20), paddingBottom: verticalScale(60) },
  
  titleWrapper: { marginBottom: verticalScale(20) },
  mainTitle: { color: "#FFF", fontSize: moderateScale(26), fontWeight: "900", letterSpacing: -0.5 },

  introBox: { backgroundColor: "#111", padding: scale(16), borderRadius: moderateScale(16), borderWidth: 1, borderColor: "#222", marginBottom: verticalScale(30) },
  introRow: { flexDirection: "row", alignItems: "center" },
  introText: { flex: 1, minWidth: 0, color: "#AAA", fontSize: moderateScale(13), lineHeight: moderateScale(20) },
  
  formContainer: { gap: verticalScale(20), marginBottom: verticalScale(40) },
  
  questionCard: { backgroundColor: "#0C0C0E", borderRadius: moderateScale(20), borderWidth: 1, borderColor: "#1A1A20", overflow: "hidden", ...iosShadow({ color: "#000", opacity: 0.5, radius: 10, offsetY: 5 }) },
  cardGradient: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  
  questionHeader: { flexDirection: "row", padding: scale(20), paddingBottom: scale(15), borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.03)" },
  questionNumberBox: { width: scale(30), height: scale(30), borderRadius: moderateScale(15), justifyContent: "center", alignItems: "center", marginRight: scale(15), flexShrink: 0 },
  questionNumberText: { fontSize: moderateScale(14), fontWeight: "900" },
  questionText: { flex: 1, minWidth: 0, color: "#FFF", fontSize: moderateScale(15), fontWeight: "bold", lineHeight: moderateScale(24), marginTop: Platform.OS === 'ios' ? 4 : 2 },
  requiredAsterisk: { color: "#FF3B30", fontWeight: "900" },
  
  answerArea: { padding: scale(20), paddingTop: scale(15) },

  yesNoRow: { flexDirection: "row", gap: scale(12) },
  yesNoBtn: { flex: 1, height: verticalScale(50), backgroundColor: "#111", borderRadius: moderateScale(12), borderWidth: 1, borderColor: "#222", justifyContent: "center", alignItems: "center" },
  yesNoText: { color: "#666", fontSize: moderateScale(14), fontWeight: "bold" },
  
  optionsWrap: { flexDirection: "row", flexWrap: "wrap", gap: scale(10) },
  optionChip: { backgroundColor: "#111", borderColor: "#222", borderWidth: 1, paddingVertical: verticalScale(12), paddingHorizontal: scale(16), borderRadius: moderateScale(12) },
  optionChipText: { color: "#888", fontSize: moderateScale(14), fontWeight: "600" },
  
  inputText: { backgroundColor: "#111", borderRadius: moderateScale(12), borderWidth: 1, borderColor: "#222", color: "#FFF", fontSize: moderateScale(15), padding: scale(16), minHeight: verticalScale(120), textAlignVertical: "top", lineHeight: moderateScale(22) },
  
  btnSubmit: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    paddingVertical: verticalScale(16),
    paddingHorizontal: scale(16),
    borderRadius: moderateScale(14),
    gap: scale(10),
    overflow: "hidden",
  },
  btnSubmitText: {
    color: theme.colors.primary,
    fontSize: moderateScale(14),
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
});