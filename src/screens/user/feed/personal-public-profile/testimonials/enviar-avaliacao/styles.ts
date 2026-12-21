import { StyleSheet } from "react-native";
import { moderateScale, scale, verticalScale } from "../../../../../../utils/responsive";

export const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111116",
    borderRadius: moderateScale(18),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: scale(16),
    marginHorizontal: scale(18),
    marginTop: verticalScale(18),
    gap: verticalScale(10),
  },
  titulo: { color: "#FFF", fontSize: moderateScale(15), fontWeight: "800" },
  sub: { color: "#A1A1AA", fontSize: moderateScale(12), lineHeight: moderateScale(17) },
  estrelasRow: { flexDirection: "row", gap: scale(8) },
  input: {
    minHeight: verticalScale(72),
    borderRadius: moderateScale(12),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "#141418",
    color: "#FFF",
    fontSize: moderateScale(13),
    padding: scale(12),
    textAlignVertical: "top",
  },
  contador: { color: "#52525B", fontSize: moderateScale(11), textAlign: "right" },
  erro: { color: "#F59E0B", fontSize: moderateScale(12) },
  botao: {
    height: verticalScale(46),
    borderRadius: moderateScale(14),
    alignItems: "center",
    justifyContent: "center",
  },
  botaoTexto: { color: "#FFF", fontSize: moderateScale(14), fontWeight: "800" },
  jaAvaliouHeader: { flexDirection: "row", alignItems: "center", gap: scale(8) },
  comentarioEnviado: { color: "#D4D4D8", fontSize: moderateScale(13), lineHeight: moderateScale(18) },
});
