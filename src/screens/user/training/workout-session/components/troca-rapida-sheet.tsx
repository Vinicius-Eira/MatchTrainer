import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MiniaturaExercicio } from "../../../../../components/training/exercise-picker-sheet";
import { Botao } from "../../../../../components/ui/botao";
import { ResponsiveSheet } from "../../../../../components/ui/responsive-sheet";
import { Text } from "../../../../../components/ui/text";
import { sugerirSubstitutos } from "../../../../../domain/training-engine/substitutos";
import { resolverEscopoAluno } from "../../../../../services/treino/aluno-treinos-service";
import {
  carregarCatalogo,
  historicoDeExercicios,
  type ExercicioCatalogo,
} from "../../../../../services/treino/catalogo-exercicios";
import type { ExercicioSessao } from "../../../../../services/treino/sessao-ativa";
import { usePlanAccent } from "../../../../../theme/plan-accent";
import { tokens } from "../../../../../theme/tokens";

interface TrocaRapidaSheetProps {
  exercicio: ExercicioSessao | null;
  userId: string;
  conexaoId: string | null;
  excluirIds: string[];
  onEscolher: (item: ExercicioCatalogo) => void;
  onBuscarOutro: () => void;
  onClose: () => void;
}

interface Sugestoes {
  chave: string;
  itens: ExercicioCatalogo[];
  feitos: Set<string>;
}

export function TrocaRapidaSheet({
  exercicio,
  userId,
  conexaoId,
  excluirIds,
  onEscolher,
  onBuscarOutro,
  onClose,
}: TrocaRapidaSheetProps) {
  const accent = usePlanAccent();
  const [sugestoes, setSugestoes] = useState<Sugestoes | null>(null);
  const chave = exercicio ? `${exercicio.id}:${exercicio.nome}` : null;
  const excluirChave = excluirIds.join(",");

  useEffect(() => {
    if (!exercicio || !chave) return;
    let ativo = true;
    const vazio = { idsRecentes: [], ids: new Set<string>(), nomes: new Set<string>() };
    Promise.all([carregarCatalogo(), historicoDeExercicios(resolverEscopoAluno(userId, conexaoId)).catch(() => vazio)])
      .then(([catalogo, historico]) => {
        if (!ativo) return;
        const base = catalogo.find((item) => item.id === exercicio.global_exercise_id) || null;
        const itens = sugerirSubstitutos(
          {
            nome: exercicio.nome,
            grupo: exercicio.grupo_muscular,
            globalId: exercicio.global_exercise_id,
            equipamento: base?.equipamento ?? null,
          },
          catalogo,
          historico,
          new Set(excluirChave ? excluirChave.split(",") : []),
          3
        );
        setSugestoes({ chave, itens, feitos: historico.ids });
      })
      .catch(() => {
        if (ativo) setSugestoes({ chave, itens: [], feitos: new Set() });
      });
    return () => {
      ativo = false;
    };
  }, [chave, conexaoId, exercicio, excluirChave, userId]);

  const pronto = sugestoes !== null && sugestoes.chave === chave;

  return (
    <ResponsiveSheet
      visible={exercicio !== null}
      onClose={onClose}
      title="Máquina ocupada?"
      subtitle={exercicio ? `Trocas para ${exercicio.nome} que trabalham o mesmo músculo` : undefined}
      footer={
        <Botao
          title="Buscar outro exercício"
          variant="secondary"
          fullWidth
          iconLeft={<Ionicons name="search" size={16} color={tokens.text.primary} />}
          onPress={onBuscarOutro}
        />
      }
    >
      {!pronto ? (
        <View style={styles.centro}>
          <ActivityIndicator color={accent.primary} />
        </View>
      ) : sugestoes.itens.length === 0 ? (
        <Text variant="body" tone="secondary" style={styles.vazio}>
          Não achamos uma troca equivalente no catálogo. Busque outro exercício.
        </Text>
      ) : (
        <View style={styles.lista}>
          {sugestoes.itens.map((item) => {
            const jaFez = sugestoes.feitos.has(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => onEscolher(item)}
                accessibilityRole="button"
                accessibilityLabel={`Trocar por ${item.nome}`}
                style={({ pressed }) => [styles.item, pressed && { backgroundColor: accent.soft, borderColor: accent.border }]}
              >
                <MiniaturaExercicio uri={item.gifUrl} tamanho={52} />
                <View style={styles.flex}>
                  <Text variant="bodySemiBold" tone="primary" numberOfLines={2}>
                    {item.nome}
                  </Text>
                  <Text variant="caption" tone="secondary" numberOfLines={1}>
                    {[item.equipamento, item.grupo].filter(Boolean).join(" • ")}
                  </Text>
                  {jaFez ? (
                    <Text variant="caption" style={{ color: accent.primary }} numberOfLines={1}>
                      Você já fez esse
                    </Text>
                  ) : null}
                </View>
                <Ionicons name="swap-horizontal" size={20} color={accent.primary} />
              </Pressable>
            );
          })}
        </View>
      )}
    </ResponsiveSheet>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  centro: {
    paddingVertical: tokens.spacing.xl,
    alignItems: "center",
  },
  vazio: {
    paddingVertical: tokens.spacing.md,
  },
  lista: {
    gap: tokens.spacing.sm,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    minHeight: 72,
    padding: tokens.spacing.sm,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    backgroundColor: tokens.surfaces.surface2,
  },
});
