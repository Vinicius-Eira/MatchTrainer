import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StatusBar, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { SafeAreaView } from "react-native-safe-area-context";
import { ExercisePickerSheet } from "../../../../components/training/exercise-picker-sheet";
import { PainModal } from "../../../../components/training/pain-modal";
import { Botao } from "../../../../components/ui/botao";
import { Text } from "../../../../components/ui/text";
import { gruposDaLista, rotuloDosGrupos } from "../../../../domain/training-engine/grupos-musculares";
import type { ExercicioCatalogo } from "../../../../services/treino/catalogo-exercicios";
import { usePreferenciasTreino } from "../../../../services/treino/preferencias-treino";
import type { TecnicaSerieSessao } from "../../../../services/treino/sessao-ativa";
import { usePlanAccent } from "../../../../theme/plan-accent";
import { tokens } from "../../../../theme/tokens";
import { useResponsive } from "../../../../utils/responsive";
import { ExerciseSessionCard } from "./components/exercise-session-card";
import { KgQuickBar, RestBar } from "./components/session-footer";
import { SessionHeader } from "./components/session-header";
import { PerguntaFinalSheet } from "./components/pergunta-final-sheet";
import { ConflitoSheet, MidiaSheet, PendentesSheet, SaidaSheet, TecnicaSheet } from "./components/session-sheets";
import { TrocaRapidaSheet } from "./components/troca-rapida-sheet";
import { styles } from "./styles";
import { useWorkoutSession } from "./use-workout-session";

const TAG_TELA_ACESA = "matchtrainer-treino-ativo";

export function WorkoutSession({ route, navigation }: any) {
  const { insets, horizontalPadding, contentMaxWidth } = useResponsive();
  const accent = usePlanAccent();
  const manterTelaAcesa = usePreferenciasTreino((s) => s.manterTelaAcesa);
  const definirManterTelaAcesa = usePreferenciasTreino((s) => s.definirManterTelaAcesa);
  const sessaoApi = useWorkoutSession(navigation, route);
  const {
    fase,
    erro,
    conflito,
    sessao,
    volumes,
    contagem,
    saidaVisivel,
    pendentesSemCheck,
    dorAlvo,
    abrirSaida,
    fecharSaida,
    fecharPendentes,
    tentarNovamente,
    sair,
    atualizarCampo,
    ajustarCarga,
    alternarSerie,
    definirTecnica,
    removerSerie,
    adicionarSerie,
    alternarSugestao,
    atualizarObservacao,
    repetirNotaAnterior,
    alternarExercicio,
    ajustarDescanso,
    pularDescanso,
    terminarDescanso,
    salvarDescansoComoPadrao,
    pedirFinalizacao,
    concluir,
    descartarTreino,
    sairMantendoAberto,
    continuarConflito,
    descartarConflito,
    abrirDor,
    fecharDor,
    registrarDor,
    perguntaFinal,
    salvandoFinal,
    responderPergunta,
    fecharPergunta,
    adicionarExercicios,
    removerExercicio,
    substituirExercicio,
  } = sessaoApi;

  const [menuVisivel, setMenuVisivel] = useState(false);
  const [midiaIndice, setMidiaIndice] = useState<number | null>(null);
  const [tecnicaAlvo, setTecnicaAlvo] = useState<{ exIndex: number; sIndex: number } | null>(null);
  const [kgFocado, setKgFocado] = useState<{ exIndex: number; sIndex: number } | null>(null);
  const [tecladoAberto, setTecladoAberto] = useState(false);
  const [trocaIndice, setTrocaIndice] = useState<number | null>(null);
  const [seletor, setSeletor] = useState<"adicionar" | "trocar" | null>(null);
  const [buscandoOutro, setBuscandoOutro] = useState(false);
  const seletorInicialRef = useRef(false);

  const modoAutonomo = Boolean(sessao?.modoAutonomo);
  const vazioLivre = fase === "pronto" && sessao?.origem === "livre" && sessao.exercicios.length === 0;

  useEffect(() => {
    if (!vazioLivre || seletorInicialRef.current) return;
    seletorInicialRef.current = true;
    const t = setTimeout(() => setSeletor("adicionar"), 300);
    return () => clearTimeout(t);
  }, [vazioLivre]);

  const idsNaSessao = useMemo(
    () => (sessao?.exercicios || []).map((ex) => ex.global_exercise_id).filter((id): id is string => Boolean(id)),
    [sessao?.exercicios]
  );

  const nomeSugerido = useMemo(() => {
    if (!sessao) return "";
    if (sessao.origem !== "livre") return sessao.treinoNome;
    const grupos = gruposDaLista(sessao.exercicios.map((ex) => ({ grupo: ex.grupo_muscular, nome: ex.nome })));
    return grupos.length > 0 ? rotuloDosGrupos(grupos, 2) : "";
  }, [sessao]);

  const abrirTroca = useCallback((exIndex: number) => {
    Keyboard.dismiss();
    setBuscandoOutro(false);
    setTrocaIndice(exIndex);
  }, []);

  const buscarOutro = useCallback(() => {
    setBuscandoOutro(true);
    setTimeout(() => setSeletor("trocar"), 320);
  }, []);

  const escolherTroca = useCallback(
    (item: ExercicioCatalogo) => {
      if (trocaIndice !== null) substituirExercicio(trocaIndice, item);
      setTrocaIndice(null);
      setSeletor(null);
    },
    [substituirExercicio, trocaIndice]
  );

  const confirmarSeletor = useCallback(
    (itens: ExercicioCatalogo[]) => {
      if (seletor === "trocar") {
        if (itens[0]) escolherTroca(itens[0]);
        return;
      }
      setSeletor(null);
      adicionarExercicios(itens);
    },
    [adicionarExercicios, escolherTroca, seletor]
  );

  const fecharSeletor = useCallback(() => {
    if (seletor === "trocar") setTrocaIndice(null);
    setSeletor(null);
  }, [seletor]);

  useEffect(() => {
    if (!manterTelaAcesa || fase !== "pronto") return;
    activateKeepAwakeAsync(TAG_TELA_ACESA).catch(() => undefined);
    return () => {
      deactivateKeepAwake(TAG_TELA_ACESA).catch(() => undefined);
    };
  }, [fase, manterTelaAcesa]);

  useEffect(() => {
    const mostrar = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setTecladoAberto(true));
    const esconder = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => {
      setTecladoAberto(false);
      setKgFocado(null);
    });
    return () => {
      mostrar.remove();
      esconder.remove();
    };
  }, []);

  const abrirTecnica = useCallback((exIndex: number, sIndex: number) => {
    Keyboard.dismiss();
    setTecnicaAlvo({ exIndex, sIndex });
  }, []);

  const escolherTecnica = useCallback(
    (tecnica: TecnicaSerieSessao) => {
      if (tecnicaAlvo) definirTecnica(tecnicaAlvo.exIndex, tecnicaAlvo.sIndex, tecnica);
      setTecnicaAlvo(null);
    },
    [definirTecnica, tecnicaAlvo]
  );

  const abrirMidia = useCallback((index: number) => {
    Keyboard.dismiss();
    setMidiaIndice(index);
  }, []);

  const ajustarKgFocado = useCallback(
    (delta: number) => {
      if (kgFocado) ajustarCarga(kgFocado.exIndex, kgFocado.sIndex, delta);
    },
    [ajustarCarga, kgFocado]
  );

  const finalizar = useCallback(() => {
    Keyboard.dismiss();
    pedirFinalizacao();
  }, [pedirFinalizacao]);

  const abrirMenu = useCallback(() => {
    Keyboard.dismiss();
    setMenuVisivel(true);
  }, []);

  const minimizar = useCallback(() => {
    Keyboard.dismiss();
    abrirSaida();
  }, [abrirSaida]);

  const fecharMenus = useCallback(() => {
    setMenuVisivel(false);
    fecharSaida();
  }, [fecharSaida]);

  const largura = Math.min(contentMaxWidth, 640);
  const descanso = sessao?.descanso ?? null;
  const mostrarRapido = Boolean(kgFocado) && tecladoAberto;
  const mostrarRodape = mostrarRapido || Boolean(descanso);
  const tecnicaAtual = tecnicaAlvo ? sessao?.exercicios[tecnicaAlvo.exIndex]?.series[tecnicaAlvo.sIndex] ?? null : null;

  if (fase !== "pronto" || !sessao) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom", "left", "right"]}>
        <StatusBar barStyle="light-content" />
        {fase === "erro" ? (
          <View style={styles.centro}>
            <MaterialCommunityIcons name="clipboard-alert-outline" size={44} color={tokens.text.muted} />
            <Text variant="title" tone="primary" style={{ textAlign: "center" }}>
              {erro || "Não foi possível carregar este treino."}
            </Text>
            <Botao title="Tentar de novo" variant="solid" fullWidth onPress={tentarNovamente} />
            <Botao title="Voltar" variant="secondary" fullWidth onPress={sair} />
          </View>
        ) : (
          <View style={styles.centro}>
            <ActivityIndicator size="large" color={tokens.brand.primary} />
          </View>
        )}
        <ConflitoSheet conflito={fase === "conflito" ? conflito : null} onContinuar={continuarConflito} onDescartar={descartarConflito} onVoltar={sair} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["left", "right"]}>
      <StatusBar barStyle="light-content" />

      <SessionHeader
        paddingTop={Math.max(insets.top, 12) + 4}
        paddingHorizontal={horizontalPadding}
        maxWidth={largura}
        treinoNome={sessao.treinoNome}
        iniciadoEm={sessao.iniciadoEm}
        seriesFeitas={contagem.feitas}
        seriesTotal={contagem.total}
        volumeKg={volumes.total}
        volumeUltimaVez={sessao.volumeUltimaVez}
        onMinimizar={minimizar}
        onMenu={abrirMenu}
        onFinalizar={finalizar}
      />

      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            {
              maxWidth: largura,
              paddingHorizontal: horizontalPadding,
              paddingBottom: mostrarRodape ? tokens.spacing.xxl : Math.max(insets.bottom, 16) + tokens.spacing.xxl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {sessao.exercicios.map((ex, index) => (
            <ExerciseSessionCard
              key={ex.id}
              ex={ex}
              index={index}
              aberto={sessao.exercicioAberto === index}
              volumeKg={volumes.porExercicio[ex.id] || 0}
              pesoCorporal={sessao.pesoCorporal}
              onToggle={alternarExercicio}
              onAbrirMidia={abrirMidia}
              onCampo={atualizarCampo}
              onCheck={alternarSerie}
              onTecnica={abrirTecnica}
              onRemover={removerSerie}
              onAdicionar={adicionarSerie}
              onSugestao={alternarSugestao}
              onObservacao={atualizarObservacao}
              onRepetirNota={repetirNotaAnterior}
              onDor={abrirDor}
              onFocoKg={setKgFocado}
              onTrocar={abrirTroca}
              onRemoverExercicio={modoAutonomo ? removerExercicio : undefined}
            />
          ))}

          {sessao.exercicios.length === 0 ? (
            <View style={[styles.centro, { paddingVertical: 48 }]}>
              <Text variant="body" tone="secondary" style={{ textAlign: "center" }}>
                {sessao.origem === "livre" ? "Treino livre: adicione o primeiro exercício para começar." : "Esta rotina ainda não tem exercícios."}
              </Text>
            </View>
          ) : null}

          {modoAutonomo ? (
            <Botao
              title="Exercício"
              variant="primary"
              fullWidth
              iconLeft={<Ionicons name="add" size={18} color={accent.primary} />}
              onPress={() => setSeletor("adicionar")}
            />
          ) : null}

          <Botao title="Finalizar treino" variant="secondary" fullWidth onPress={finalizar} />
        </ScrollView>

        {mostrarRodape ? (
          <View
            style={[
              styles.rodape,
              { paddingHorizontal: horizontalPadding, paddingBottom: tecladoAberto ? tokens.spacing.sm : Math.max(insets.bottom, 12) },
            ]}
          >
            <View style={[styles.rodapeInner, { maxWidth: largura }]}>
              {mostrarRapido ? <KgQuickBar onAjustar={ajustarKgFocado} /> : null}
              {descanso && !mostrarRapido ? (
                <RestBar
                  descanso={descanso}
                  onAjustar={ajustarDescanso}
                  onPular={pularDescanso}
                  onTerminar={terminarDescanso}
                  onSalvarPadrao={salvarDescansoComoPadrao}
                />
              ) : null}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      <SaidaSheet
        visible={saidaVisivel || menuVisivel}
        modo={menuVisivel && !saidaVisivel ? "menu" : "saida"}
        manterTelaAcesa={manterTelaAcesa}
        onAlternarTela={definirManterTelaAcesa}
        onContinuar={fecharMenus}
        onSairMantendo={() => {
          setMenuVisivel(false);
          sairMantendoAberto();
        }}
        onDescartar={() => {
          setMenuVisivel(false);
          descartarTreino();
        }}
      />

      <PendentesSheet
        quantidade={pendentesSemCheck}
        onMarcar={() => concluir(true)}
        onIgnorar={() => concluir(false)}
        onVoltar={fecharPendentes}
      />

      <TecnicaSheet
        visible={Boolean(tecnicaAlvo)}
        atual={tecnicaAtual?.tecnica ?? null}
        numero={tecnicaAtual?.numero ?? null}
        onEscolher={escolherTecnica}
        onClose={() => setTecnicaAlvo(null)}
      />

      <MidiaSheet exercicio={midiaIndice !== null ? sessao.exercicios[midiaIndice] ?? null : null} onClose={() => setMidiaIndice(null)} />

      <TrocaRapidaSheet
        exercicio={trocaIndice !== null && !buscandoOutro ? sessao.exercicios[trocaIndice] ?? null : null}
        userId={sessao.userId}
        conexaoId={sessao.conexaoId}
        excluirIds={idsNaSessao}
        onEscolher={escolherTroca}
        onBuscarOutro={buscarOutro}
        onClose={() => setTrocaIndice(null)}
      />

      <ExercisePickerSheet
        visible={seletor !== null}
        onClose={fecharSeletor}
        onConfirmar={confirmarSeletor}
        multiplo={seletor !== "trocar"}
        titulo={seletor === "trocar" ? "Trocar exercício" : "Adicionar exercícios"}
        excluirIds={seletor === "trocar" ? idsNaSessao : []}
      />

      <PerguntaFinalSheet
        key={perguntaFinal ?? "nenhuma"}
        pergunta={perguntaFinal}
        nomeSugerido={nomeSugerido}
        salvando={salvandoFinal}
        onResponder={responderPergunta}
        onClose={fecharPergunta}
      />

      <PainModal
        isVisible={Boolean(dorAlvo)}
        onClose={fecharDor}
        session_id={sessao.treinoId}
        session_exercise_id={dorAlvo?.id || ""}
        exercicioNome={dorAlvo?.nome || ""}
        onSaveSuccess={registrarDor}
      />
    </SafeAreaView>
  );
}
