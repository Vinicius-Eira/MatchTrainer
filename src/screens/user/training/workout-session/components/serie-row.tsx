import React, { useState } from "react";
import { Pressable, View } from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { Ionicons } from "@expo/vector-icons";
import { Text, TextInput } from "../../../../../components/ui/text";
import type { TipoRecorde } from "../../../../../domain/training-engine/recordes";
import type { SerieSessao, TecnicaSerieSessao } from "../../../../../services/treino/sessao-ativa";
import { tokens } from "../../../../../theme/tokens";
import { styles } from "../styles";

export const ROTULO_TECNICA: Record<TecnicaSerieSessao, { sigla: string; cor: string; fundo: string } | null> = {
  normal: null,
  aquecimento: { sigla: "W", cor: tokens.semantic.aviso.text, fundo: tokens.semantic.aviso.soft },
  drop_set: { sigla: "D", cor: tokens.semantic.info.text, fundo: tokens.semantic.info.soft },
  falha: { sigla: "F", cor: tokens.semantic.elite.text, fundo: tokens.semantic.elite.soft },
};

interface SerieRowProps {
  serie: SerieSessao;
  exIndex: number;
  sIndex: number;
  anterior: string;
  placeholderKg: string;
  placeholderReps: string;
  recorde: TipoRecorde | null;
  ativa: boolean;
  onCampo: (exIndex: number, sIndex: number, campo: "carga_feita" | "reps_feitas", valor: string) => void;
  onCheck: (exIndex: number, sIndex: number) => void;
  onTecnica: (exIndex: number, sIndex: number) => void;
  onRemover: (exIndex: number, sIndex: number) => void;
  onFocoKg: (alvo: { exIndex: number; sIndex: number } | null) => void;
}

export const SerieRow = React.memo(function SerieRow({
  serie,
  exIndex,
  sIndex,
  anterior,
  placeholderKg,
  placeholderReps,
  recorde,
  ativa,
  onCampo,
  onCheck,
  onTecnica,
  onRemover,
  onFocoKg,
}: SerieRowProps) {
  const [focoKg, setFocoKg] = useState(false);
  const [focoReps, setFocoReps] = useState(false);
  const rotulo = ROTULO_TECNICA[serie.tecnica];
  const concluida = serie.concluida;

  const renderAcao = (_progresso: unknown, _translacao: unknown, metodos: { close: () => void }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Remover série ${serie.numero}`}
      onPress={() => {
        metodos.close();
        onRemover(exIndex, sIndex);
      }}
      style={({ pressed }) => [styles.swipeAcao, pressed && styles.pressionado]}
    >
      <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
      <Text variant="caption" style={{ color: "#FFFFFF" }}>
        Remover
      </Text>
    </Pressable>
  );

  return (
    <ReanimatedSwipeable friction={2} rightThreshold={40} overshootRight={false} renderRightActions={renderAcao}>
      <View
        style={[
          styles.serieLinha,
          ativa && !concluida && styles.serieAtiva,
          concluida && styles.serieConcluida,
          recorde && styles.serieRecorde,
        ]}
      >
        <Pressable
          onPress={() => onTecnica(exIndex, sIndex)}
          accessibilityRole="button"
          accessibilityLabel={`Tipo da série ${serie.numero}`}
          style={({ pressed }) => [
            styles.serieBadge,
            rotulo ? { backgroundColor: rotulo.fundo } : null,
            pressed && styles.pressionado,
          ]}
        >
          <Text
            variant="tableCell"
            tabular
            style={{ color: rotulo ? rotulo.cor : concluida ? tokens.semantic.sucesso.text : tokens.text.secondary }}
          >
            {rotulo ? rotulo.sigla : serie.numero}
          </Text>
        </Pressable>

        <View style={styles.colAnterior}>
          {recorde ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <Ionicons name="trophy" size={12} color={tokens.semantic.pr.color} />
              <Text variant="caption" tabular numberOfLines={1} style={{ color: tokens.semantic.pr.text, flexShrink: 1 }}>
                {recorde === "carga" ? "Recorde" : "Recorde e1RM"}
              </Text>
            </View>
          ) : (
            <Text
              variant="tableCell"
              tabular
              tone="muted"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {anterior || "-"}
            </Text>
          )}
        </View>

        <View style={styles.colKg}>
          <TextInput
            variant="tableCell"
            style={[styles.input, focoKg && styles.inputFocado]}
            keyboardType="decimal-pad"
            keyboardAppearance="dark"
            value={serie.carga_feita}
            placeholder={placeholderKg || "kg"}
            placeholderTextColor={tokens.text.disabled}
            onChangeText={(valor) => onCampo(exIndex, sIndex, "carga_feita", valor)}
            onFocus={() => {
              setFocoKg(true);
              onFocoKg({ exIndex, sIndex });
            }}
            onBlur={() => {
              setFocoKg(false);
              onFocoKg(null);
            }}
            selectTextOnFocus
            maxLength={6}
            accessibilityLabel={`Carga da série ${serie.numero}`}
          />
        </View>

        <View style={styles.colReps}>
          <TextInput
            variant="tableCell"
            style={[styles.input, focoReps && styles.inputFocado]}
            keyboardType="number-pad"
            keyboardAppearance="dark"
            value={serie.reps_feitas}
            placeholder={placeholderReps || "reps"}
            placeholderTextColor={tokens.text.disabled}
            onChangeText={(valor) => onCampo(exIndex, sIndex, "reps_feitas", valor)}
            onFocus={() => setFocoReps(true)}
            onBlur={() => setFocoReps(false)}
            selectTextOnFocus
            maxLength={4}
            accessibilityLabel={`Repetições da série ${serie.numero}`}
          />
        </View>

        <View style={styles.colCheck}>
          <Pressable
            onPress={() => onCheck(exIndex, sIndex)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: concluida }}
            accessibilityLabel={`Concluir série ${serie.numero}`}
            hitSlop={4}
            style={({ pressed }) => [
              styles.check,
              concluida
                ? { backgroundColor: tokens.semantic.sucesso.color, borderColor: tokens.semantic.sucesso.color }
                : ativa
                  ? { backgroundColor: tokens.brand.primarySoft, borderColor: tokens.brand.primaryBorder }
                  : { backgroundColor: tokens.surfaces.surface3, borderColor: tokens.borders.subtle },
              pressed && styles.pressionado,
            ]}
          >
            <Ionicons
              name="checkmark"
              size={20}
              color={concluida ? "#000000" : ativa ? tokens.brand.primary : tokens.text.muted}
            />
          </Pressable>
        </View>
      </View>
    </ReanimatedSwipeable>
  );
});
