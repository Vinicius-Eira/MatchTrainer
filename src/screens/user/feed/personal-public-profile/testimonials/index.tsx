import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../../../../../components/ui/text";
import { hexToRgba } from "../use-personal-public-profile";
import { styles } from "./styles";

interface TestimonialsProps {
  notaMedia: number;
  totalAvaliacoes?: number;
  avaliacoes: any[];
  depoimentosFixadosIds: string[];
  accent?: string;
}

export function Testimonials({
  notaMedia,
  totalAvaliacoes,
  avaliacoes,
  depoimentosFixadosIds,
  accent = "#FF6B00",
}: TestimonialsProps) {
  const accentSoft = hexToRgba(accent, 0.13);
  const accentBorder = hexToRgba(accent, 0.38);
  const totalReal = totalAvaliacoes ?? avaliacoes.length;

  const ordenadas = [...avaliacoes].sort((a, b) => {
    const aFix = depoimentosFixadosIds.includes(a.id) ? 1 : 0;
    const bFix = depoimentosFixadosIds.includes(b.id) ? 1 : 0;
    return bFix - aFix;
  });

  return (
    <View style={styles.container}>
      {totalReal > 0 ? (
        <View style={styles.resumoCard}>
          <View style={styles.notaBox}>
            <Text style={styles.notaGrande} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.45}>{notaMedia > 0 ? notaMedia.toFixed(1) : "Não possui nota"}</Text>
            <Text style={styles.notaScale}>de 5.0</Text>
          </View>
          <View style={styles.resumoDivider} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.starsRow}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Ionicons
                  key={i}
                  name={i < Math.round(notaMedia || 5) ? "star" : "star-outline"}
                  size={16}
                  color={accent}
                />
              ))}
            </View>
            <Text style={styles.resumoSub}>
              Baseado em {totalReal} {totalReal === 1 ? "avaliação real" : "avaliações reais"} de alunos
            </Text>
            <View style={styles.verifiedTagRow}>
              <Ionicons name="shield-checkmark" size={12} color="#22C55E" />
              <Text style={styles.verifiedTagText}>Avaliações verificadas no app</Text>
            </View>
          </View>
        </View>
      ) : null}

      {ordenadas.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={[styles.emptyIconRing, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
            <Ionicons name="star-outline" size={26} color={accent} />
          </View>
          <Text style={styles.emptyTitle}>Avaliações Verificadas</Text>
          <Text style={styles.emptyDesc}>
            Os depoimentos reais dos alunos aparecerão aqui assim que concluírem o primeiro ciclo de treinos.
          </Text>
        </View>
      ) : (
        ordenadas.map((av) => {
          const fixado = depoimentosFixadosIds.includes(av.id);
          const nomeAluno = av.usuarios?.nome || "Aluno MatchTrainer";
          return (
            <View
              key={av.id}
              style={[
                styles.reviewCard,
                fixado && {
                  borderColor: accentBorder,
                  backgroundColor: hexToRgba(accent, 0.06),
                },
              ]}
            >
              {fixado ? (
                <View style={[styles.pinTag, { backgroundColor: accentSoft, borderColor: accentBorder }]}>
                  <Ionicons name="pin" size={11} color={accent} />
                  <Text style={[styles.pinTagText, { color: accent }]}>Depoimento em Destaque</Text>
                </View>
              ) : null}
              <View style={styles.reviewHeader}>
                <View style={styles.avatar}>
                  <Text style={[styles.avatarLetter, { color: accent }]}>{nomeAluno.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.nome} numberOfLines={1}>
                    {nomeAluno}
                  </Text>
                  <View style={styles.starsSmallRow}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Ionicons key={i} name={i < av.nota ? "star" : "star-outline"} size={12} color={accent} />
                    ))}
                  </View>
                </View>
                <View style={styles.verifiedPillMini}>
                  <Ionicons name="checkmark-circle" size={12} color="#22C55E" />
                  <Text style={styles.verifiedPillMiniText}>Verificada</Text>
                </View>
              </View>
              {av.comentario ? <Text style={styles.comentario}>{`"${av.comentario}"`}</Text> : null}
            </View>
          );
        })
      )}
    </View>
  );
}
