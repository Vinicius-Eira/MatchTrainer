import React, { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MiniaturaExercicio } from "../../../../components/training/exercise-picker-sheet";
import { Chip } from "../../../../components/ui/chip";
import { Stepper } from "../../../../components/ui/stepper";
import { SurfaceCard } from "../../../../components/ui/surface-card";
import { Text, TextInput } from "../../../../components/ui/text";
import { formatarFaixaReps, type ExercicioRotina } from "../../../../services/treino/rotinas-service";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";

export function formatarDescanso(segundos: number): string {
  const total = Math.max(0, Math.round(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  if (minutos === 0) return `${resto}s`;
  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

interface CartaoExercicioEditorProps {
  exercicio: ExercicioRotina;
  indice: number;
  total: number;
  aberto: boolean;
  bisetComProximo: boolean;
  bisetComAnterior: boolean;
  onAlternar: (chave: string) => void;
  onAtualizar: (chave: string, mudancas: Partial<ExercicioRotina>) => void;
  onMover: (chave: string, direcao: -1 | 1) => void;
  onTrocar: (chave: string) => void;
  onRemover: (chave: string) => void;
  onAlternarBiset: (chave: string) => void;
}

function BotaoIcone({
  icone,
  rotulo,
  onPress,
  disabled,
  cor,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  rotulo: string;
  onPress: () => void;
  disabled?: boolean;
  cor?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      hitSlop={4}
      style={({ pressed }) => [styles.botaoIcone, disabled && styles.desabilitado, pressed && styles.pressionado]}
    >
      <Ionicons name={icone} size={18} color={cor ?? tokens.text.secondary} />
    </Pressable>
  );
}

function CartaoExercicioEditorBase({
  exercicio,
  indice,
  total,
  aberto,
  bisetComProximo,
  bisetComAnterior,
  onAlternar,
  onAtualizar,
  onMover,
  onTrocar,
  onRemover,
  onAlternarBiset,
}: CartaoExercicioEditorProps) {
  const accent = usePlanAccent();
  const resumo = `${exercicio.series} × ${formatarFaixaReps(exercicio.repsMin, exercicio.repsMax)} • ${formatarDescanso(exercicio.descansoSeg)}`;

  return (
    <View>
      {bisetComAnterior ? (
        <View style={styles.elo}>
          <Ionicons name="link" size={14} color={accent.primary} />
          <Text variant="caption" style={{ color: accent.primary }}>
            Bi-set
          </Text>
        </View>
      ) : null}
      <SurfaceCard level={aberto ? 2 : 1} accent={aberto ? "primary" : "none"} padded={false}>
        <Pressable
          onPress={() => onAlternar(exercicio.chave)}
          accessibilityRole="button"
          accessibilityState={{ expanded: aberto }}
          accessibilityLabel={`${exercicio.nome}, ${resumo}`}
          style={styles.cabecalho}
        >
          <Text variant="label" tone="muted" tabular style={styles.numero}>
            {indice + 1}
          </Text>
          <MiniaturaExercicio uri={exercicio.gifUrl} tamanho={44} />
          <View style={styles.textos}>
            <Text variant="bodySemiBold" tone="primary" numberOfLines={2}>
              {exercicio.nome}
            </Text>
            <Text variant="caption" tone="secondary" tabular numberOfLines={1}>
              {resumo}
            </Text>
          </View>
          <Ionicons name={aberto ? "chevron-up" : "chevron-down"} size={18} color={tokens.text.muted} />
        </Pressable>

        {aberto ? (
          <View style={styles.corpo}>
            <Stepper label="Séries" value={exercicio.series} min={1} max={10} onChange={(valor) => onAtualizar(exercicio.chave, { series: valor })} />
            <View style={styles.linhaDupla}>
              <Stepper
                style={styles.metade}
                label="Reps mín."
                value={exercicio.repsMin}
                min={1}
                max={50}
                onChange={(valor) =>
                  onAtualizar(exercicio.chave, { repsMin: valor, repsMax: Math.max(valor, exercicio.repsMax) })
                }
              />
              <Stepper
                style={styles.metade}
                label="Reps máx."
                value={exercicio.repsMax}
                min={1}
                max={50}
                onChange={(valor) =>
                  onAtualizar(exercicio.chave, { repsMax: valor, repsMin: Math.min(valor, exercicio.repsMin) })
                }
              />
            </View>
            <Stepper
              label="Descanso"
              value={exercicio.descansoSeg}
              step={15}
              min={0}
              max={600}
              formatValue={formatarDescanso}
              onChange={(valor) => onAtualizar(exercicio.chave, { descansoSeg: valor })}
            />
            <View>
              <Text variant="label" tone="secondary" style={styles.rotuloNota}>
                Nota fixa
              </Text>
              <TextInput
                value={exercicio.nota}
                onChangeText={(texto) => onAtualizar(exercicio.chave, { nota: texto })}
                placeholder="Ex.: banco no furo 3, pegada fechada"
                placeholderTextColor={tokens.text.muted}
                variant="body"
                multiline
                maxLength={240}
                style={styles.nota}
              />
            </View>
            <View style={styles.acoes}>
              <Chip
                label={bisetComProximo ? "Bi-set ligado" : "Bi-set com o próximo"}
                icon="link"
                size="sm"
                selected={bisetComProximo}
                disabled={indice >= total - 1 && !bisetComProximo}
                onPress={() => onAlternarBiset(exercicio.chave)}
              />
              <View style={styles.acoesIcones}>
                <BotaoIcone icone="arrow-up" rotulo="Mover para cima" disabled={indice === 0} onPress={() => onMover(exercicio.chave, -1)} />
                <BotaoIcone
                  icone="arrow-down"
                  rotulo="Mover para baixo"
                  disabled={indice >= total - 1}
                  onPress={() => onMover(exercicio.chave, 1)}
                />
                <BotaoIcone icone="swap-horizontal" rotulo="Trocar exercício" cor={accent.primary} onPress={() => onTrocar(exercicio.chave)} />
                <BotaoIcone
                  icone="trash-outline"
                  rotulo="Remover exercício"
                  cor={tokens.semantic.destrutivo.color}
                  onPress={() => onRemover(exercicio.chave)}
                />
              </View>
            </View>
          </View>
        ) : null}
      </SurfaceCard>
    </View>
  );
}

export const CartaoExercicioEditor = memo(CartaoExercicioEditorBase);

const styles = StyleSheet.create({
  elo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "center",
    paddingVertical: 2,
  },
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    minHeight: 64,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  numero: {
    width: 18,
    textAlign: "center",
  },
  textos: {
    flex: 1,
    minWidth: 0,
  },
  corpo: {
    gap: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    paddingBottom: tokens.spacing.md,
  },
  linhaDupla: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  metade: {
    flexGrow: 1,
    flexBasis: 136,
  },
  rotuloNota: {
    marginBottom: 6,
  },
  nota: {
    minHeight: 48,
    maxHeight: 110,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    backgroundColor: tokens.surfaces.surface1,
    color: tokens.text.primary,
    textAlignVertical: "top",
  },
  acoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  acoesIcones: {
    flexDirection: "row",
    gap: 4,
  },
  botaoIcone: {
    width: tokens.touchTarget.min,
    height: tokens.touchTarget.min,
    borderRadius: tokens.radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tokens.surfaces.surface2,
  },
  desabilitado: {
    opacity: 0.35,
  },
  pressionado: {
    opacity: 0.7,
  },
});
