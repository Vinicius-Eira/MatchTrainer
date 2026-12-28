import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ExercisePickerSheet } from "../../../components/training/exercise-picker-sheet";
import { Botao } from "../../../components/ui/botao";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { ResponsiveSheet } from "../../../components/ui/responsive-sheet";
import { ScreenContainer } from "../../../components/ui/screen-container";
import { SurfaceCard } from "../../../components/ui/surface-card";
import { Text, TextInput } from "../../../components/ui/text";
import { mostrarToast } from "../../../components/ui/toast";
import { historicoDeExercicios, type ExercicioCatalogo } from "../../../services/treino/catalogo-exercicios";
import { resolverEscopoAluno } from "../../../services/treino/aluno-treinos-service";
import {
  buscarRotina,
  excluirRotina,
  exercicioDoCatalogo,
  salvarRotina,
  type ExercicioRotina,
} from "../../../services/treino/rotinas-service";
import { supabase } from "../../../services/supabase";
import { usePlanAccent } from "../../../theme/plan-accent";
import { tokens } from "../../../theme/tokens";
import { tatil } from "../../../utils/haptics";
import { useResponsive } from "../../../utils/responsive";
import { CartaoExercicioEditor } from "./components/cartao-exercicio-editor";

type ModoSeletor = { tipo: "adicionar" } | { tipo: "trocar"; chave: string } | null;

function proximoCodigoBiset(lista: ExercicioRotina[]): string {
  const usados = new Set(lista.map((ex) => ex.biset).filter(Boolean));
  let indice = 1;
  while (usados.has(`S${indice}`)) indice += 1;
  return `S${indice}`;
}

export function RotinaEditor({ navigation, route }: any) {
  const rotinaId: string | null = route?.params?.rotinaId ? String(route.params.rotinaId) : null;
  const accent = usePlanAccent();
  const { isCompact, insets } = useResponsive();
  const [carregando, setCarregando] = useState(Boolean(rotinaId));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [nome, setNome] = useState(rotinaId ? "" : "Nova rotina");
  const [exercicios, setExercicios] = useState<ExercicioRotina[]>([]);
  const [aberto, setAberto] = useState<string | null>(null);
  const [seletor, setSeletor] = useState<ModoSeletor>(rotinaId ? null : { tipo: "adicionar" });
  const [sujo, setSujo] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [recentes, setRecentes] = useState<string[]>([]);
  const [saidaPendente, setSaidaPendente] = useState<any>(null);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const liberadoRef = useRef(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
      if (!ativo) return;
      setUserId(user.id);
      historicoDeExercicios(resolverEscopoAluno(user.id, null))
        .then((historico) => ativo && setRecentes(historico.idsRecentes))
        .catch(() => {});
      if (!rotinaId) return;
      const rotina = await buscarRotina(rotinaId);
      if (!ativo) return;
      if (!rotina) throw new Error("Esta rotina não existe mais.");
      setNome(rotina.nome);
      setExercicios(rotina.exercicios);
      setCarregando(false);
    })().catch((err: any) => {
      if (!ativo) return;
      setErro(err?.message || "Não foi possível abrir a rotina.");
      setCarregando(false);
    });
    return () => {
      ativo = false;
    };
  }, [rotinaId]);

  useEffect(() => {
    const remover = navigation.addListener("beforeRemove", (evento: any) => {
      if (liberadoRef.current || !sujo) return;
      evento.preventDefault();
      setSaidaPendente(evento.data.action);
    });
    return remover;
  }, [navigation, sujo]);

  const mudar = useCallback((fn: (lista: ExercicioRotina[]) => ExercicioRotina[]) => {
    setExercicios((lista) => fn(lista));
    setSujo(true);
  }, []);

  const alternar = useCallback((chave: string) => setAberto((atual) => (atual === chave ? null : chave)), []);

  const atualizar = useCallback(
    (chave: string, mudancas: Partial<ExercicioRotina>) =>
      mudar((lista) => lista.map((ex) => (ex.chave === chave ? { ...ex, ...mudancas } : ex))),
    [mudar]
  );

  const mover = useCallback(
    (chave: string, direcao: -1 | 1) =>
      mudar((lista) => {
        const indice = lista.findIndex((ex) => ex.chave === chave);
        const destino = indice + direcao;
        if (indice < 0 || destino < 0 || destino >= lista.length) return lista;
        const nova = [...lista];
        [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
        tatil.selecao();
        return nova;
      }),
    [mudar]
  );

  const remover = useCallback(
    (chave: string) => {
      const indice = exercicios.findIndex((ex) => ex.chave === chave);
      const alvo = exercicios[indice];
      if (!alvo) return;
      tatil.aviso();
      mudar((lista) => lista.filter((ex) => ex.chave !== chave));
      setAberto(null);
      mostrarToast({
        message: `${alvo.nome} removido`,
        tone: "neutral",
        actionLabel: "Desfazer",
        onAction: () =>
          mudar((lista) => {
            if (lista.some((ex) => ex.chave === alvo.chave)) return lista;
            const nova = [...lista];
            nova.splice(Math.min(indice, nova.length), 0, alvo);
            return nova;
          }),
      });
    },
    [exercicios, mudar]
  );

  const alternarBiset = useCallback(
    (chave: string) =>
      mudar((lista) => {
        const indice = lista.findIndex((ex) => ex.chave === chave);
        const atual = lista[indice];
        const proximo = lista[indice + 1];
        if (!atual || !proximo) return lista;
        const ligado = Boolean(atual.biset) && atual.biset === proximo.biset;
        const nova = [...lista];
        if (ligado) {
          nova[indice] = { ...atual, biset: indice > 0 && lista[indice - 1].biset === atual.biset ? atual.biset : null };
          nova[indice + 1] = { ...proximo, biset: lista[indice + 2]?.biset === proximo.biset ? proximo.biset : null };
          return nova;
        }
        const codigo = atual.biset || proximo.biset || proximoCodigoBiset(lista);
        nova[indice] = { ...atual, biset: codigo };
        nova[indice + 1] = { ...proximo, biset: codigo };
        tatil.selecao();
        return nova;
      }),
    [mudar]
  );

  const confirmarSeletor = useCallback(
    (itens: ExercicioCatalogo[]) => {
      const modo = seletor;
      setSeletor(null);
      if (!modo || itens.length === 0) return;
      if (modo.tipo === "trocar") {
        const item = itens[0];
        mudar((lista) =>
          lista.map((ex) =>
            ex.chave === modo.chave
              ? { ...ex, exerciseId: null, globalExerciseId: item.id, nome: item.nome, grupo: item.grupo, equipamento: item.equipamento, gifUrl: item.gifUrl }
              : ex
          )
        );
        tatil.sucesso();
        return;
      }
      const novos = itens.map(exercicioDoCatalogo);
      mudar((lista) => [...lista, ...novos]);
      setAberto(novos.length === 1 ? novos[0].chave : null);
      tatil.sucesso();
    },
    [mudar, seletor]
  );

  const salvar = async () => {
    if (!userId || salvando) return;
    if (!nome.trim()) {
      mostrarToast({ message: "Dê um nome para a rotina", tone: "aviso" });
      return;
    }
    if (exercicios.length === 0) {
      mostrarToast({ message: "Adicione pelo menos 1 exercício", tone: "aviso" });
      return;
    }
    setSalvando(true);
    try {
      await salvarRotina(userId, { id: rotinaId, nome, exercicios });
      tatil.sucesso();
      liberadoRef.current = true;
      mostrarToast({ message: rotinaId ? "Rotina atualizada" : "Rotina criada", tone: "sucesso" });
      navigation.goBack();
    } catch (err: any) {
      tatil.erro();
      mostrarToast({ message: err?.message || "Não foi possível salvar agora", tone: "destrutivo" });
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!rotinaId) return;
    setConfirmandoExclusao(false);
    setSalvando(true);
    try {
      await excluirRotina(rotinaId);
      liberadoRef.current = true;
      mostrarToast({ message: "Rotina excluída. Seu histórico continua salvo.", tone: "neutral" });
      navigation.goBack();
    } catch (err: any) {
      mostrarToast({ message: err?.message || "Não foi possível excluir agora", tone: "destrutivo" });
      setSalvando(false);
    }
  };

  const idsNaRotina = useMemo(
    () => exercicios.map((ex) => ex.globalExerciseId).filter((id): id is string => Boolean(id)),
    [exercicios]
  );

  const header = (
    <View style={styles.header}>
      <BotaoVoltar onPress={() => navigation.goBack()} />
      <TextInput
        value={nome}
        onChangeText={(texto) => {
          setNome(texto);
          setSujo(true);
        }}
        placeholder="Nome da rotina"
        placeholderTextColor={tokens.text.muted}
        variant={isCompact ? "h3" : "h2"}
        maxLength={60}
        style={[styles.nome, { borderBottomColor: accent.border }]}
        accessibilityLabel="Nome da rotina"
      />
    </View>
  );

  const footer = (
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
      <Botao
        title="Exercício"
        variant="primary"
        style={styles.footerBotao}
        iconLeft={<Ionicons name="add" size={18} color={accent.primary} />}
        onPress={() => setSeletor({ tipo: "adicionar" })}
        disabled={carregando || Boolean(erro)}
      />
      <Botao
        title="Salvar"
        variant="solid"
        style={styles.footerBotao}
        loading={salvando}
        disabled={carregando || Boolean(erro)}
        onPress={salvar}
      />
    </View>
  );

  return (
    <ScreenContainer scroll keyboardAvoiding header={header} footer={footer} contentContainerStyle={styles.conteudo}>
      {carregando ? (
        <View style={styles.centro}>
          <ActivityIndicator color={accent.primary} />
        </View>
      ) : erro ? (
        <SurfaceCard>
          <Text variant="body" tone="secondary">
            {erro}
          </Text>
        </SurfaceCard>
      ) : exercicios.length === 0 ? (
        <SurfaceCard accent="primary" level={2}>
          <View style={styles.vazio}>
            <Ionicons name="list-outline" size={28} color={accent.primary} />
            <Text variant="title" tone="primary" style={styles.textoCentro}>
              Sua rotina ainda está vazia
            </Text>
            <Text variant="body" tone="secondary" style={styles.textoCentro}>
              Toque em Exercício para buscar no catálogo. Dá para marcar vários de uma vez.
            </Text>
          </View>
        </SurfaceCard>
      ) : (
        exercicios.map((ex, indice) => (
          <CartaoExercicioEditor
            key={ex.chave}
            exercicio={ex}
            indice={indice}
            total={exercicios.length}
            aberto={aberto === ex.chave}
            bisetComProximo={Boolean(ex.biset) && exercicios[indice + 1]?.biset === ex.biset}
            bisetComAnterior={Boolean(ex.biset) && exercicios[indice - 1]?.biset === ex.biset}
            onAlternar={alternar}
            onAtualizar={atualizar}
            onMover={mover}
            onTrocar={(chave) => setSeletor({ tipo: "trocar", chave })}
            onRemover={remover}
            onAlternarBiset={alternarBiset}
          />
        ))
      )}

      {rotinaId && !carregando && !erro ? (
        <Botao
          title="Excluir rotina"
          variant="ghost"
          textStyle={{ color: tokens.semantic.destrutivo.color }}
          onPress={() => setConfirmandoExclusao(true)}
          style={styles.excluir}
        />
      ) : null}

      <ExercisePickerSheet
        visible={seletor !== null}
        onClose={() => setSeletor(null)}
        onConfirmar={confirmarSeletor}
        multiplo={seletor?.tipo !== "trocar"}
        titulo={seletor?.tipo === "trocar" ? "Trocar exercício" : "Adicionar exercícios"}
        recentesIds={recentes}
        excluirIds={seletor?.tipo === "trocar" ? idsNaRotina : []}
      />

      <ResponsiveSheet
        visible={saidaPendente !== null}
        onClose={() => setSaidaPendente(null)}
        presentation="dialog"
        title="Descartar alterações?"
        subtitle="O que você mudou nesta rotina ainda não foi salvo."
        footer={
          <View style={styles.dialogo}>
            <Botao title="Continuar editando" variant="solid" fullWidth onPress={() => setSaidaPendente(null)} />
            <Botao
              title="Descartar"
              variant="destrutivo"
              fullWidth
              onPress={() => {
                const acao = saidaPendente;
                liberadoRef.current = true;
                setSaidaPendente(null);
                if (acao) navigation.dispatch(acao);
              }}
            />
          </View>
        }
      >
        <View />
      </ResponsiveSheet>

      <ResponsiveSheet
        visible={confirmandoExclusao}
        onClose={() => setConfirmandoExclusao(false)}
        presentation="dialog"
        title="Excluir esta rotina?"
        subtitle="Os treinos que você já fez continuam no histórico e na Evolução."
        footer={
          <View style={styles.dialogo}>
            <Botao title="Manter rotina" variant="secondary" fullWidth onPress={() => setConfirmandoExclusao(false)} />
            <Botao title="Excluir rotina" variant="destrutivo" fullWidth onPress={excluir} />
          </View>
        }
      >
        <View />
      </ResponsiveSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.sm,
  },
  nome: {
    flex: 1,
    minHeight: 48,
    color: tokens.text.primary,
    borderBottomWidth: 1,
    paddingVertical: 4,
  },
  conteudo: {
    gap: tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
  },
  centro: {
    paddingVertical: tokens.spacing.xxl,
    alignItems: "center",
  },
  vazio: {
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.md,
  },
  textoCentro: {
    textAlign: "center",
  },
  excluir: {
    marginTop: tokens.spacing.md,
  },
  footer: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm,
    paddingBottom: tokens.spacing.md,
    borderTopWidth: 1,
    borderTopColor: tokens.borders.subtle,
    backgroundColor: tokens.surfaces.canvas,
  },
  footerBotao: {
    flex: 1,
  },
  dialogo: {
    gap: tokens.spacing.sm,
  },
});
