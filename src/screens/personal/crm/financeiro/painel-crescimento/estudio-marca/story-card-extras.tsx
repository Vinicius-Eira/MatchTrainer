import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text } from "../../../../../../components/ui/text";
import { moderateScale, scale, verticalScale } from "../../../../../../utils/responsive";
import { dicaLimpa, ModalidadeAvaliacao, textoModalidadeAvaliacao, TipoCard } from "./conteudo-cards";
import { styles } from "./styles";

interface StoryCardExtrasProps {
  tipo: TipoCard;
  nomePersonal: string;
  especialidades: string[];
  cor: string;
  corSoft: string;
  corBorda: string;
  fotoPersonal: React.ReactNode;
  fotoUrl?: string | null;
  cref: React.ReactNode;
  crefTexto?: string;
  cidade?: string | null;
  crefVerificado?: boolean;
  dica: string;
  modalidadeAvaliacao: ModalidadeAvaliacao;
  tempoExperiencia: string | null;
  notaMedia: number;
  totalAvaliacoes: number;
}

const ITENS_AVALIACAO = [
  "Análise do seu objetivo e histórico",
  "Composição corporal e postura",
  "Plano de treino sob medida",
];

function tamanhoDica(texto: string) {
  if (texto.length > 130) return x.dicaTextoLonga;
  if (texto.length > 85) return x.dicaTextoMedia;
  return null;
}

function Especialidades({ itens, corBorda }: { itens: string[]; corBorda: string }) {
  if (itens.length === 0) return null;
  return (
    <View style={x.pillsCompact}>
      {itens.map((item) => (
        <View key={item} style={[styles.specPill, { borderColor: corBorda }]}>
          <Text allowFontScaling={false} style={styles.specPillText} numberOfLines={1}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function StoryCardExtras({
  tipo,
  nomePersonal,
  especialidades,
  cor,
  corSoft,
  corBorda,
  fotoPersonal,
  fotoUrl = null,
  cref,
  crefTexto = "Personal Trainer",
  cidade = null,
  crefVerificado = false,
  dica,
  modalidadeAvaliacao,
  tempoExperiencia,
  notaMedia,
  totalAvaliacoes,
}: StoryCardExtrasProps) {
  if (tipo === "apresentacao") {
    const temMetricas = Boolean(tempoExperiencia) || totalAvaliacoes > 0;
    return (
      <View style={styles.cardCentro}>
        {fotoPersonal}
        <View style={x.kickerRow}>
          <View style={[x.kickerLine, { backgroundColor: cor }]} />
          <Text allowFontScaling={false} style={[x.kicker, { color: cor }]} numberOfLines={1}>
            PRAZER, EU SOU
          </Text>
          <View style={[x.kickerLine, { backgroundColor: cor }]} />
        </View>
        <Text
          allowFontScaling={false}
          style={x.nomeEditorial}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.78}
        >
          {nomePersonal}
        </Text>
        {cref}
        <Especialidades itens={especialidades} corBorda={corBorda} />
        {temMetricas ? (
          <View style={x.statsRow}>
            {tempoExperiencia ? (
              <View style={[x.statBox, { borderTopColor: cor }]}>
                <Text
                  allowFontScaling={false}
                  style={[x.statVal, { color: cor }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.62}
                >
                  {tempoExperiencia}
                </Text>
                <Text allowFontScaling={false} style={x.statLabel} numberOfLines={1}>
                  EXPERIÊNCIA
                </Text>
              </View>
            ) : null}
            {totalAvaliacoes > 0 ? (
              <View style={[x.statBox, { borderTopColor: "#22C55E" }]}>
                <Text allowFontScaling={false} style={[x.statVal, { color: "#22C55E" }]} numberOfLines={1}>
                  {notaMedia.toFixed(1)}★
                </Text>
                <Text allowFontScaling={false} style={x.statLabel} numberOfLines={1}>
                  NOTA DOS ALUNOS
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={[x.ctaHeroBox, { backgroundColor: corSoft, borderColor: cor }]}>
          <View style={[x.ctaDot, { backgroundColor: cor }]} />
          <Text
            allowFontScaling={false}
            style={x.ctaText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
          >
            Bora treinar comigo? Chama no direct
          </Text>
        </View>
      </View>
    );
  }

  if (tipo === "dica") {
    const textoDica = dicaLimpa(dica);
    return (
      <View style={x.dicaWrap}>
        <View style={x.dicaTopRow}>
          <View style={[x.dicaIcone, { backgroundColor: corSoft, borderColor: corBorda }]}>
            <Ionicons name="bulb" size={19} color={cor} />
          </View>
          <View style={x.dicaTopTextos}>
            <Text allowFontScaling={false} style={[x.dicaKicker, { color: cor }]} numberOfLines={1}>
              DICA DO PERSONAL
            </Text>
            <Text allowFontScaling={false} style={x.dicaSubKicker} numberOfLines={1}>
              APLIQUE NO PRÓXIMO TREINO
            </Text>
          </View>
        </View>

        <View style={[x.dicaBox, { borderColor: corBorda, borderLeftColor: cor }]}>
          <View style={[x.dicaAccentBar, { backgroundColor: cor }]} />
          <Text allowFontScaling={false} style={[x.dicaTexto, tamanhoDica(textoDica)]} numberOfLines={8}>
            {textoDica}
          </Text>
          <View style={x.dicaSaveRow}>
            <Ionicons name="bookmark" size={12} color={cor} />
            <Text allowFontScaling={false} style={x.dicaSaveText} numberOfLines={1}>
              SALVE PARA NÃO ESQUECER
            </Text>
          </View>
        </View>

        <View style={x.assinaturaCard}>
          <View style={[x.miniAvatarRing, { borderColor: cor }]}>
            {fotoUrl ? (
              <Image source={{ uri: fotoUrl }} style={x.miniAvatarImg} />
            ) : (
              <Text allowFontScaling={false} style={[x.miniAvatarInitial, { color: cor }]}>
                {nomePersonal.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={x.assinaturaTextos}>
            <Text allowFontScaling={false} style={[x.assinaturaTag, { color: cor }]} numberOfLines={1}>
              ORIENTAÇÃO POR
            </Text>
            <Text allowFontScaling={false} style={x.assinaturaNome} numberOfLines={1}>
              {nomePersonal}
            </Text>
            <View style={x.assinaturaCrefRow}>
              {crefVerificado ? <MaterialCommunityIcons name="check-decagram" size={12} color="#22C55E" /> : null}
              <Text allowFontScaling={false} style={x.assinaturaCrefTexto} numberOfLines={1}>
                {crefTexto}
                {cidade ? ` • ${cidade}` : ""}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (tipo === "avaliacao") {
    return (
      <View style={styles.cardCentro}>
        {fotoPersonal}
        <Text
          allowFontScaling={false}
          style={x.nomeEditorial}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.78}
        >
          {nomePersonal}
        </Text>
        {cref}
        <View style={[x.avaliacaoHeroBox, { backgroundColor: corSoft, borderColor: cor }]}>
          <View style={[styles.vagasDot, { backgroundColor: cor }]} />
          <Text
            allowFontScaling={false}
            style={x.avaliacaoTitulo}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
          >
            {textoModalidadeAvaliacao(modalidadeAvaliacao).toUpperCase()}
          </Text>
        </View>
        <View style={[x.listaCard, { borderColor: corBorda, borderLeftColor: cor }]}>
          <Text allowFontScaling={false} style={[x.listaKicker, { color: cor }]} numberOfLines={1}>
            O QUE ESTÁ INCLUSO
          </Text>
          {ITENS_AVALIACAO.map((item) => (
            <View key={item} style={x.itemAvaliacao}>
              <View style={[x.checkBullet, { backgroundColor: corSoft, borderColor: corBorda }]}>
                <Ionicons name="checkmark" size={11} color={cor} />
              </View>
              <Text allowFontScaling={false} style={x.itemAvaliacaoTexto} numberOfLines={2}>
                {item}
              </Text>
            </View>
          ))}
        </View>
        <Text allowFontScaling={false} style={x.avaliacaoCtaHint} numberOfLines={2}>
          Agende seu diagnóstico pelo direct e descubra seu ponto de partida
        </Text>
      </View>
    );
  }

  return null;
}

const x = StyleSheet.create({
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(8),
    marginBottom: verticalScale(3),
  },
  kickerLine: { width: scale(16), height: 2, borderRadius: 1, opacity: 0.75 },
  kicker: {
    fontSize: moderateScale(10),
    fontWeight: "900",
    letterSpacing: 1.8,
    textAlign: "center",
    includeFontPadding: false,
  },
  nomeEditorial: {
    color: "#FFFFFF",
    fontSize: moderateScale(23),
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.4,
    includeFontPadding: false,
  },
  pillsCompact: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: scale(6),
    marginTop: verticalScale(10),
  },
  statsRow: {
    width: "100%",
    flexDirection: "row",
    gap: scale(8),
    marginTop: verticalScale(12),
  },
  statBox: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(8),
    borderRadius: moderateScale(14),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    borderTopWidth: 2,
    backgroundColor: "#14141D",
  },
  statVal: {
    fontSize: moderateScale(16),
    fontWeight: "900",
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  statLabel: {
    color: "#A1A1AA",
    fontSize: moderateScale(9),
    fontWeight: "800",
    letterSpacing: 0.5,
    marginTop: 3,
    textAlign: "center",
  },
  ctaHeroBox: {
    width: "100%",
    marginTop: verticalScale(12),
    paddingVertical: verticalScale(11),
    paddingHorizontal: scale(14),
    borderRadius: moderateScale(16),
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(8),
  },
  ctaDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  ctaText: {
    color: "#FFFFFF",
    fontSize: moderateScale(12.5),
    fontWeight: "900",
    letterSpacing: 0.2,
    flexShrink: 1,
    includeFontPadding: false,
  },

  dicaWrap: { width: "100%", alignItems: "center" },
  dicaTopRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: scale(10),
    marginBottom: verticalScale(12),
  },
  dicaIcone: {
    width: scale(38),
    height: scale(38),
    borderRadius: moderateScale(12),
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  dicaTopTextos: { flex: 1, minWidth: 0 },
  dicaKicker: {
    fontSize: moderateScale(11),
    fontWeight: "900",
    letterSpacing: 1.4,
    includeFontPadding: false,
  },
  dicaSubKicker: {
    color: "#A1A1AA",
    fontSize: moderateScale(9.5),
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 2,
  },
  dicaBox: {
    width: "100%",
    paddingVertical: verticalScale(18),
    paddingHorizontal: scale(18),
    borderRadius: moderateScale(20),
    borderWidth: 1,
    borderLeftWidth: 4,
    backgroundColor: "#12121B",
  },
  dicaAccentBar: {
    width: scale(30),
    height: 3,
    borderRadius: 2,
    marginBottom: verticalScale(12),
  },
  dicaTexto: {
    color: "#FFFFFF",
    fontSize: moderateScale(17.5),
    fontWeight: "800",
    lineHeight: moderateScale(24.5),
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  dicaTextoMedia: {
    fontSize: moderateScale(15.5),
    lineHeight: moderateScale(22),
  },
  dicaTextoLonga: {
    fontSize: moderateScale(14),
    lineHeight: moderateScale(20),
  },
  dicaSaveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(6),
    marginTop: verticalScale(14),
    paddingTop: verticalScale(10),
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  dicaSaveText: {
    color: "#D4D4DC",
    fontSize: moderateScale(9.5),
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  assinaturaCard: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: scale(11),
    marginTop: verticalScale(14),
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(12),
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.10)",
    backgroundColor: "#14141D",
  },
  miniAvatarRing: {
    width: scale(44),
    height: scale(44),
    borderRadius: moderateScale(22),
    borderWidth: 2,
    backgroundColor: "#1A1A26",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  miniAvatarImg: { width: "100%", height: "100%" },
  miniAvatarInitial: { fontSize: moderateScale(18), fontWeight: "900" },
  assinaturaTextos: { flex: 1, minWidth: 0 },
  assinaturaTag: {
    fontSize: moderateScale(8.5),
    fontWeight: "900",
    letterSpacing: 1,
    includeFontPadding: false,
  },
  assinaturaNome: {
    color: "#FFFFFF",
    fontSize: moderateScale(14.5),
    fontWeight: "900",
    letterSpacing: -0.2,
    marginTop: 1,
    includeFontPadding: false,
  },
  assinaturaCrefRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  assinaturaCrefTexto: {
    color: "#B4B4BE",
    fontSize: moderateScale(10.5),
    fontWeight: "700",
    flexShrink: 1,
  },

  avaliacaoHeroBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: scale(8),
    marginTop: verticalScale(14),
    paddingVertical: verticalScale(11),
    paddingHorizontal: scale(14),
    borderRadius: moderateScale(16),
    borderWidth: 1.5,
  },
  avaliacaoTitulo: {
    color: "#FFFFFF",
    fontSize: moderateScale(14.5),
    fontWeight: "900",
    letterSpacing: 0.5,
    flexShrink: 1,
    includeFontPadding: false,
  },
  listaCard: {
    width: "100%",
    marginTop: verticalScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(14),
    borderRadius: moderateScale(16),
    borderWidth: 1,
    borderLeftWidth: 3.5,
    backgroundColor: "#12121B",
    gap: verticalScale(8),
  },
  listaKicker: {
    fontSize: moderateScale(9.5),
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: verticalScale(2),
    includeFontPadding: false,
  },
  itemAvaliacao: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(9),
  },
  checkBullet: {
    width: scale(20),
    height: scale(20),
    borderRadius: moderateScale(10),
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  itemAvaliacaoTexto: {
    flex: 1,
    minWidth: 0,
    color: "#F4F4F5",
    fontSize: moderateScale(12),
    lineHeight: moderateScale(16),
    fontWeight: "700",
  },
  avaliacaoCtaHint: {
    color: "#B4B4BE",
    fontSize: moderateScale(11),
    lineHeight: moderateScale(15.5),
    fontWeight: "600",
    textAlign: "center",
    marginTop: verticalScale(10),
    paddingHorizontal: scale(6),
  },
});
