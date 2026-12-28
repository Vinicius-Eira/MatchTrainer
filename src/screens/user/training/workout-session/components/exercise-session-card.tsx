import React, { useMemo } from "react";
import { Pressable, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { ExerciseMediaPlayer } from "../../../../../components/exercise/exercise-media-player";
import { Text, TextInput } from "../../../../../components/ui/text";
import { recordesDoExercicio, referenciaDoHistorico } from "../../../../../domain/training-engine/recordes";
import type { ExercicioSessao } from "../../../../../services/treino/sessao-ativa";
import { tokens } from "../../../../../theme/tokens";
import { styles } from "../styles";
import { placeholderKg, placeholderReps, textoAnterior } from "../use-workout-session";
import { SerieRow } from "./serie-row";

interface ExerciseSessionCardProps {
  ex: ExercicioSessao;
  index: number;
  aberto: boolean;
  volumeKg: number;
  pesoCorporal: number | null;
  onToggle: (index: number) => void;
  onAbrirMidia: (index: number) => void;
  onCampo: (exIndex: number, sIndex: number, campo: "carga_feita" | "reps_feitas", valor: string) => void;
  onCheck: (exIndex: number, sIndex: number) => void;
  onTecnica: (exIndex: number, sIndex: number) => void;
  onRemover: (exIndex: number, sIndex: number) => void;
  onAdicionar: (exIndex: number) => void;
  onSugestao: (exIndex: number) => void;
  onObservacao: (exIndex: number, valor: string) => void;
  onRepetirNota: (exIndex: number) => void;
  onDor: (exId: string, exNome: string) => void;
  onFocoKg: (alvo: { exIndex: number; sIndex: number } | null) => void;
  onTrocar?: (exIndex: number) => void;
  onRemoverExercicio?: (exIndex: number) => void;
}

export const ExerciseSessionCard = React.memo(function ExerciseSessionCard({
  ex,
  index,
  aberto,
  volumeKg,
  pesoCorporal,
  onToggle,
  onAbrirMidia,
  onCampo,
  onCheck,
  onTecnica,
  onRemover,
  onAdicionar,
  onSugestao,
  onObservacao,
  onRepetirNota,
  onDor,
  onFocoKg,
  onTrocar,
  onRemoverExercicio,
}: ExerciseSessionCardProps) {
  const series = ex.series;
  const feitas = series.filter((s) => s.concluida).length;
  const completo = series.length > 0 && feitas === series.length;
  const indiceAtivo = series.findIndex((s) => !s.concluida);
  const sugestao = ex.historicoAnalise?.sugestaoProximaSessao;
  const temTecnica = Boolean(ex.tecnica) && ex.tecnica !== "Normal";

  const recordes = useMemo(
    () => recordesDoExercicio(series, ex.tipo_carga, referenciaDoHistorico(ex.historicoAnalise), pesoCorporal),
    [series, ex.tipo_carga, ex.historicoAnalise, pesoCorporal]
  );
  const temRecorde = recordes.some(Boolean);

  const subtitulo = [
    `${feitas}/${series.length} séries`,
    ex.grupo_muscular || "Geral",
    volumeKg > 0 ? `${volumeKg.toLocaleString("pt-BR")} kg` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={[styles.card, aberto && styles.cardAberto, completo && !aberto && styles.cardCompleto]}>
      <View style={styles.cardHeader}>
        <Pressable
          onPress={() => onAbrirMidia(index)}
          disabled={!ex.imagem_url}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Ver execução de ${ex.nome}`}
          style={styles.thumb}
        >
          <ExerciseMediaPlayer url={ex.imagem_url} thumbnailUrl={ex.thumbnail_url} mode="thumbnail" />
        </Pressable>

        <Pressable
          onPress={() => onToggle(index)}
          accessibilityRole="button"
          accessibilityState={{ expanded: aberto }}
          style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, minHeight: 48 }}
        >
          <View style={styles.cardTitulo}>
            <Text variant="title" tone={completo && !aberto ? "secondary" : "primary"} numberOfLines={2}>
              {ex.nome}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1} tabular>
              {subtitulo}
              {temTecnica ? <Text variant="caption" tone="accent">{` · ${ex.tecnica}`}</Text> : null}
            </Text>
          </View>
          {temRecorde ? <Ionicons name="trophy" size={18} color={tokens.semantic.pr.color} /> : null}
          {completo && !aberto ? (
            <Ionicons name="checkmark-circle" size={24} color={tokens.semantic.sucesso.color} />
          ) : (
            <Ionicons name={aberto ? "chevron-up" : "chevron-down"} size={20} color={tokens.text.muted} />
          )}
        </Pressable>
      </View>

      {aberto ? (
        <View style={styles.cardBody}>
          {ex.observacao_personal || ex.observacao_anterior ? (
            <View style={styles.chipsWrap}>
              {ex.observacao_personal ? (
                <View style={[styles.notaChip, { borderColor: tokens.borders.accent, backgroundColor: tokens.brand.primarySoft }]}>
                  <Ionicons name="pin" size={13} color={tokens.brand.primary} style={{ marginTop: 2 }} />
                  <Text variant="caption" tone="body" style={{ flexShrink: 1 }}>
                    {ex.observacao_personal}
                  </Text>
                </View>
              ) : null}
              {ex.observacao_anterior ? (
                <Pressable
                  onPress={() => onRepetirNota(index)}
                  accessibilityRole="button"
                  accessibilityLabel="Repetir a nota da última vez"
                  style={({ pressed }) => [
                    styles.notaChip,
                    { borderColor: tokens.borders.default, backgroundColor: tokens.surfaces.surface2 },
                    pressed && styles.pressionado,
                  ]}
                >
                  <Ionicons name="time-outline" size={13} color={tokens.text.secondary} style={{ marginTop: 2 }} />
                  <Text variant="caption" tone="secondary" style={{ flexShrink: 1 }}>
                    Última vez: {ex.observacao_anterior}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {sugestao?.disponivel ? (
            <View style={styles.sugestaoBox}>
              <MaterialCommunityIcons name="lightning-bolt" size={16} color={tokens.brand.primary} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="label" tone="primary" numberOfLines={2}>
                  {sugestao.tituloCurto}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={2}>
                  {sugestao.explicacao}
                </Text>
              </View>
              <Pressable
                onPress={() => onSugestao(index)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.botaoTexto,
                  {
                    minHeight: 40,
                    borderColor: ex.sugestao_aplicada ? tokens.semantic.sucesso.border : tokens.brand.primaryBorder,
                    backgroundColor: ex.sugestao_aplicada ? tokens.semantic.sucesso.soft : tokens.surfaces.surface1,
                  },
                  pressed && styles.pressionado,
                ]}
              >
                <Ionicons
                  name={ex.sugestao_aplicada ? "checkmark" : "trending-up"}
                  size={14}
                  color={ex.sugestao_aplicada ? tokens.semantic.sucesso.color : tokens.brand.primary}
                />
                <Text variant="label" style={{ color: ex.sugestao_aplicada ? tokens.semantic.sucesso.color : tokens.brand.primary }}>
                  {ex.sugestao_aplicada ? "Aplicado" : "Aplicar"}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={{ gap: 6 }}>
            <View style={styles.tabelaHeader}>
              <View style={styles.colSerie}>
                <Text variant="tableHeader" tone="muted">Série</Text>
              </View>
              <View style={styles.colAnterior}>
                <Text variant="tableHeader" tone="muted">Anterior</Text>
              </View>
              <View style={styles.colKg}>
                <Text variant="tableHeader" tone="muted" style={{ textAlign: "center" }}>Kg</Text>
              </View>
              <View style={styles.colReps}>
                <Text variant="tableHeader" tone="muted" style={{ textAlign: "center" }}>Reps</Text>
              </View>
              <View style={styles.colCheck}>
                <Ionicons name="checkmark" size={14} color={tokens.text.muted} />
              </View>
            </View>

            {series.map((serie, sIndex) => (
              <SerieRow
                key={serie.id}
                serie={serie}
                exIndex={index}
                sIndex={sIndex}
                anterior={textoAnterior(ex, sIndex)}
                placeholderKg={placeholderKg(ex, sIndex)}
                placeholderReps={placeholderReps(ex, sIndex)}
                recorde={recordes[sIndex] ?? null}
                ativa={sIndex === indiceAtivo}
                onCampo={onCampo}
                onCheck={onCheck}
                onTecnica={onTecnica}
                onRemover={onRemover}
                onFocoKg={onFocoKg}
              />
            ))}
          </View>

          <Pressable
            onPress={() => onAdicionar(index)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.botaoTexto, pressed && styles.pressionado]}
          >
            <Ionicons name="add" size={18} color={tokens.text.body} />
            <Text variant="label" tone="body">Série</Text>
          </Pressable>

          {onTrocar || onRemoverExercicio ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: tokens.spacing.sm }}>
              {onTrocar ? (
                <Pressable
                  onPress={() => onTrocar(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`Trocar ${ex.nome} por outro exercício`}
                  style={({ pressed }) => [styles.botaoTexto, { flexGrow: 1 }, pressed && styles.pressionado]}
                >
                  <Ionicons name="swap-horizontal" size={18} color={tokens.text.body} />
                  <Text variant="label" tone="body" numberOfLines={1}>Máquina ocupada? Trocar</Text>
                </Pressable>
              ) : null}
              {onRemoverExercicio ? (
                <Pressable
                  onPress={() => onRemoverExercicio(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remover ${ex.nome} do treino`}
                  style={({ pressed }) => [styles.botaoTexto, pressed && styles.pressionado]}
                >
                  <Ionicons name="trash-outline" size={18} color={tokens.semantic.destrutivo.color} />
                  <Text variant="label" style={{ color: tokens.semantic.destrutivo.color }}>Remover</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <TextInput
            variant="body"
            style={styles.notaInput}
            placeholder="Nota para a próxima vez (banco, pegada, ajuste)"
            placeholderTextColor={tokens.text.disabled}
            keyboardAppearance="dark"
            value={ex.observacao_aluno}
            onChangeText={(valor) => onObservacao(index, valor)}
            multiline
            maxLength={280}
          />

          <Pressable
            onPress={() => onDor(ex.id, ex.nome)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.dorBotao, pressed && styles.pressionado]}
          >
            <Ionicons name={ex.relato_dor ? "alert-circle" : "alert-circle-outline"} size={18} color={tokens.semantic.aviso.color} />
            <Text variant="label" tone="aviso" style={{ flex: 1 }} numberOfLines={1}>
              {ex.relato_dor ? "Desconforto registrado neste exercício" : "Relatar dor ou desconforto"}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={tokens.semantic.aviso.color} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
});
