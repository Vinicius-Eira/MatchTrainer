import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Botao } from "../ui/botao";
import { Chip } from "../ui/chip";
import { ResponsiveSheet } from "../ui/responsive-sheet";
import { Text, TextInput } from "../ui/text";
import {
  carregarCatalogo,
  catalogoEmCache,
  EQUIPAMENTOS_FILTRO,
  filtrarCatalogo,
  GRUPOS_FILTRO,
  type ExercicioCatalogo,
} from "../../services/treino/catalogo-exercicios";
import { usePlanAccent } from "../../theme/plan-accent";
import { tokens } from "../../theme/tokens";
import { tatil } from "../../utils/haptics";
import { useResponsive } from "../../utils/responsive";

const FILTRO_RECENTES = "__recentes__";

interface ExercisePickerSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirmar: (itens: ExercicioCatalogo[]) => void;
  multiplo?: boolean;
  titulo?: string;
  recentesIds?: string[];
  excluirIds?: string[];
}

function MiniaturaExercicio({ uri, tamanho = 48 }: { uri: string | null; tamanho?: number }) {
  if (!uri) {
    return (
      <View style={[styles.thumb, { width: tamanho, height: tamanho }]}>
        <Ionicons name="barbell-outline" size={20} color={tokens.text.muted} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={[styles.thumb, { width: tamanho, height: tamanho }]}
      contentFit="cover"
      autoplay={false}
      recyclingKey={uri}
      cachePolicy="memory-disk"
    />
  );
}

export { MiniaturaExercicio };

export function ExercisePickerSheet({
  visible,
  onClose,
  onConfirmar,
  multiplo = true,
  titulo = "Adicionar exercícios",
  recentesIds = [],
  excluirIds = [],
}: ExercisePickerSheetProps) {
  const accent = usePlanAccent();
  const { height } = useResponsive();
  const [catalogo, setCatalogo] = useState<ExercicioCatalogo[]>(() => catalogoEmCache() || []);
  const [carregando, setCarregando] = useState(() => !catalogoEmCache());
  const [erro, setErro] = useState<string | null>(null);
  const [termo, setTermo] = useState("");
  const [grupo, setGrupo] = useState<string | null>(recentesIds.length > 0 ? FILTRO_RECENTES : null);
  const [equipamento, setEquipamento] = useState<string | null>(null);
  const [selecionados, setSelecionados] = useState<string[]>([]);

  useEffect(() => {
    if (!visible || catalogoEmCache()) return;
    let ativo = true;
    carregarCatalogo()
      .then((lista) => {
        if (!ativo) return;
        setCatalogo(lista);
        setCarregando(false);
      })
      .catch(() => {
        if (!ativo) return;
        setErro("Não foi possível carregar os exercícios. Verifique a conexão.");
        setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [visible]);

  const excluidos = useMemo(() => new Set(excluirIds), [excluirIds]);
  const lista = useMemo(() => {
    if (grupo === FILTRO_RECENTES) {
      const porId = new Map(catalogo.map((item) => [item.id, item]));
      const recentes = recentesIds.map((id) => porId.get(id)).filter((item): item is ExercicioCatalogo => Boolean(item));
      return filtrarCatalogo(recentes, { termo, equipamento }).filter((item) => !excluidos.has(item.id));
    }
    return filtrarCatalogo(catalogo, { termo, grupo, equipamento }).filter((item) => !excluidos.has(item.id));
  }, [catalogo, equipamento, excluidos, grupo, recentesIds, termo]);

  const porId = useMemo(() => new Map(catalogo.map((item) => [item.id, item])), [catalogo]);

  const fechar = () => {
    setSelecionados([]);
    setTermo("");
    onClose();
  };

  const alternar = (item: ExercicioCatalogo) => {
    tatil.selecao();
    if (!multiplo) {
      setSelecionados([]);
      setTermo("");
      onConfirmar([item]);
      return;
    }
    setSelecionados((atual) => (atual.includes(item.id) ? atual.filter((id) => id !== item.id) : [...atual, item.id]));
  };

  const confirmar = () => {
    const itens = selecionados.map((id) => porId.get(id)).filter((item): item is ExercicioCatalogo => Boolean(item));
    setSelecionados([]);
    setTermo("");
    onConfirmar(itens);
  };

  const alturaLista = Math.max(220, Math.round(height * 0.9) - 330);

  return (
    <ResponsiveSheet
      visible={visible}
      onClose={fechar}
      title={titulo}
      subtitle={multiplo ? "Toque para marcar vários de uma vez" : "Toque para escolher"}
      scrollable={false}
      footer={
        multiplo ? (
          <Botao
            title={selecionados.length > 0 ? `Adicionar ${selecionados.length}` : "Selecione exercícios"}
            variant="solid"
            fullWidth
            disabled={selecionados.length === 0}
            onPress={confirmar}
          />
        ) : undefined
      }
    >
      <View style={styles.busca}>
        <Ionicons name="search" size={18} color={tokens.text.muted} />
        <TextInput
          value={termo}
          onChangeText={setTermo}
          placeholder="Buscar exercício"
          placeholderTextColor={tokens.text.muted}
          variant="body"
          style={styles.buscaInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {termo ? (
          <Pressable onPress={() => setTermo("")} hitSlop={10} accessibilityLabel="Limpar busca">
            <Ionicons name="close-circle" size={18} color={tokens.text.muted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {recentesIds.length > 0 ? (
          <Chip
            label="Recentes"
            icon="time-outline"
            size="sm"
            selected={grupo === FILTRO_RECENTES}
            onPress={() => setGrupo(grupo === FILTRO_RECENTES ? null : FILTRO_RECENTES)}
          />
        ) : null}
        <Chip label="Todos" size="sm" selected={grupo === null} onPress={() => setGrupo(null)} />
        {GRUPOS_FILTRO.map((nome) => (
          <Chip key={nome} label={nome} size="sm" selected={grupo === nome} onPress={() => setGrupo(grupo === nome ? null : nome)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {EQUIPAMENTOS_FILTRO.map((nome) => (
          <Chip
            key={nome}
            label={nome}
            size="sm"
            selected={equipamento === nome}
            onPress={() => setEquipamento(equipamento === nome ? null : nome)}
          />
        ))}
      </ScrollView>

      <View style={{ height: alturaLista }}>
        {carregando ? (
          <View style={styles.centro}>
            <ActivityIndicator color={accent.primary} />
          </View>
        ) : erro ? (
          <View style={styles.centro}>
            <Text variant="body" tone="secondary" style={styles.textoCentro}>
              {erro}
            </Text>
          </View>
        ) : (
          <FlatList
            data={lista}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            windowSize={7}
            ListEmptyComponent={
              <View style={styles.centro}>
                <Text variant="body" tone="secondary" style={styles.textoCentro}>
                  Nada encontrado com esses filtros.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const marcado = selecionados.includes(item.id);
              return (
                <Pressable
                  onPress={() => alternar(item)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: marcado }}
                  accessibilityLabel={item.nome}
                  style={({ pressed }) => [
                    styles.item,
                    marcado && { borderColor: accent.border, backgroundColor: accent.soft },
                    pressed && styles.itemPressed,
                  ]}
                >
                  <MiniaturaExercicio uri={item.gifUrl} />
                  <View style={styles.itemTextos}>
                    <Text variant="bodySemiBold" tone="primary" numberOfLines={2}>
                      {item.nome}
                    </Text>
                    <Text variant="caption" tone="secondary" numberOfLines={1}>
                      {[item.grupo, item.equipamento].filter(Boolean).join(" • ")}
                    </Text>
                  </View>
                  {multiplo ? (
                    <View style={[styles.check, marcado && { backgroundColor: accent.primary, borderColor: accent.primary }]}>
                      {marcado ? <Ionicons name="checkmark" size={16} color={accent.onPrimary} /> : null}
                    </View>
                  ) : (
                    <Ionicons name="swap-horizontal" size={18} color={accent.primary} />
                  )}
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </ResponsiveSheet>
  );
}

const styles = StyleSheet.create({
  busca: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    minHeight: 46,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.borders.default,
    backgroundColor: tokens.surfaces.surface2,
  },
  buscaInput: {
    flex: 1,
    minHeight: 44,
    color: tokens.text.primary,
    paddingVertical: 0,
  },
  chips: {
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xl,
  },
  textoCentro: {
    textAlign: "center",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    minHeight: 64,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
    marginBottom: tokens.spacing.xs,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: "transparent",
  },
  itemPressed: {
    opacity: 0.8,
  },
  itemTextos: {
    flex: 1,
    minWidth: 0,
  },
  thumb: {
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.surfaces.surface3,
    alignItems: "center",
    justifyContent: "center",
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: tokens.borders.strong,
    alignItems: "center",
    justifyContent: "center",
  },
});
