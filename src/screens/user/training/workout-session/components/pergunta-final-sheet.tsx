import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Botao } from "../../../../../components/ui/botao";
import { ResponsiveSheet } from "../../../../../components/ui/responsive-sheet";
import { Text, TextInput } from "../../../../../components/ui/text";
import { tokens } from "../../../../../theme/tokens";
import type { AcaoFinal, PerguntaFinal } from "../use-workout-session";

interface PerguntaFinalSheetProps {
  pergunta: PerguntaFinal | null;
  nomeSugerido: string;
  salvando: boolean;
  onResponder: (acao: AcaoFinal) => void;
  onClose: () => void;
}

export function PerguntaFinalSheet({ pergunta, nomeSugerido, salvando, onResponder, onClose }: PerguntaFinalSheetProps) {
  const [nome, setNome] = useState(nomeSugerido);
  const salvarRotina = pergunta === "salvar-rotina";

  return (
    <ResponsiveSheet
      visible={pergunta !== null}
      onClose={onClose}
      dismissOnBackdrop={!salvando}
      title={salvarRotina ? "Salvar como rotina?" : "Atualizar a rotina com as mudanças?"}
      subtitle={
        salvarRotina
          ? "Assim você repete este treino com 1 toque na aba Rotinas."
          : "Você trocou, adicionou ou removeu exercícios. Quer que a rotina fique assim nas próximas vezes?"
      }
      footer={
        <View style={styles.acoes}>
          {salvarRotina ? (
            <>
              <Botao
                title="Salvar rotina e finalizar"
                variant="solid"
                fullWidth
                loading={salvando}
                disabled={!nome.trim()}
                onPress={() => onResponder({ tipo: "criar", nome: nome.trim() })}
              />
              <Botao
                title="Só salvar o treino"
                variant="secondary"
                fullWidth
                disabled={salvando}
                onPress={() => onResponder({ tipo: "nenhuma" })}
              />
            </>
          ) : (
            <>
              <Botao
                title="Atualizar rotina"
                variant="solid"
                fullWidth
                loading={salvando}
                onPress={() => onResponder({ tipo: "atualizar" })}
              />
              <Botao
                title="Manter a rotina como estava"
                variant="secondary"
                fullWidth
                disabled={salvando}
                onPress={() => onResponder({ tipo: "nenhuma" })}
              />
            </>
          )}
        </View>
      }
    >
      {salvarRotina ? (
        <View style={styles.campo}>
          <Text variant="label" tone="secondary">
            Nome da rotina
          </Text>
          <TextInput
            value={nome}
            onChangeText={setNome}
            placeholder="Ex.: Treino A, Peito e Tríceps"
            placeholderTextColor={tokens.text.muted}
            maxLength={60}
            style={styles.input}
            accessibilityLabel="Nome da rotina"
          />
        </View>
      ) : (
        <View />
      )}
    </ResponsiveSheet>
  );
}

const styles = StyleSheet.create({
  acoes: {
    gap: tokens.spacing.sm,
  },
  campo: {
    gap: tokens.spacing.xs,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    backgroundColor: tokens.surfaces.surface2,
    color: tokens.text.primary,
  },
});
