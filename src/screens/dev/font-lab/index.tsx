import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Botao } from "../../../components/ui/botao";
import { BotaoVoltar } from "../../../components/ui/botao-voltar";
import { Chip } from "../../../components/ui/chip";
import { ResponsiveSheet } from "../../../components/ui/responsive-sheet";
import { ScreenContainer } from "../../../components/ui/screen-container";
import { Stepper } from "../../../components/ui/stepper";
import { SurfaceCard } from "../../../components/ui/surface-card";
import { Text, TextInput } from "../../../components/ui/text";
import { mostrarToast } from "../../../components/ui/toast";
import { useFontLabStore } from "../../../store/use-font-lab-store";
import { tokens } from "../../../theme/tokens";
import { FONT_PRESETS, FONT_PRESET_LIST, type FontPresetId } from "../../../theme/typography";
import { tatil } from "../../../utils/haptics";
import { useResponsive } from "../../../utils/responsive";
import { styles } from "./styles";

interface MockSerie {
  id: string;
  numero: number;
  anterior: string;
  anteriorCompacto: string;
  carga: string;
  reps: string;
  concluida: boolean;
  isPr?: boolean;
}

const INITIAL_SERIES: MockSerie[] = [
  { id: "1", numero: 1, anterior: "60 kg x 10", anteriorCompacto: "60x10", carga: "60", reps: "10", concluida: true },
  { id: "2", numero: 2, anterior: "62,5 kg x 9", anteriorCompacto: "62,5x9", carga: "65", reps: "9", concluida: true, isPr: true },
  { id: "3", numero: 3, anterior: "62,5 kg x 8", anteriorCompacto: "62,5x8", carga: "65", reps: "8", concluida: false },
  { id: "4", numero: 4, anterior: "60 kg x 8", anteriorCompacto: "60x8", carga: "62,5", reps: "8", concluida: false },
];

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function FixedStoryPreview() {
  const fixed = useResponsive({ fixedDimensions: { width: 360, height: 640 } });

  return (
    <View style={styles.fixedCardPreview}>
      <View>
        <Text variant="kicker" tone="accent" fixedScale>
          MATCHTRAINER • 9:16
        </Text>
        <Text variant="h2" tone="primary" fixedScale style={{ marginTop: 6 }}>
          Supino Inclinado
        </Text>
        <Text variant="caption" tone="secondary" fixedScale>
          Canvas fixo {fixed.width}x{fixed.height} (escala travada)
        </Text>
      </View>

      <View>
        <View style={styles.prPill}>
          <Ionicons name="trophy" size={12} color={tokens.semantic.pr.color} />
          <Text variant="kicker" tone="pr" fixedScale>
            NOVO PR +2,5 KG
          </Text>
        </View>
        <Text variant="display" tabular tone="primary" fixedScale style={{ marginTop: 8 }}>
          65,0 kg
        </Text>
        <Text variant="caption" tone="sucesso" fixedScale>
          Volume total 2.340 kg
        </Text>
      </View>
    </View>
  );
}

export function FontLabScreen({ navigation }: any) {
  const { width } = useResponsive();
  const presetId = useFontLabStore((state) => state.presetId);
  const setPresetId = useFontLabStore((state) => state.setPresetId);

  const [simulate360, setSimulate360] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(88);
  const [timerRunning, setTimerRunning] = useState(true);
  const [tickDecimo, setTickDecimo] = useState(0);
  const [series, setSeries] = useState<MockSerie[]>(INITIAL_SERIES);
  const [selectedChip, setSelectedChip] = useState("peito");
  const [stepperCarga, setStepperCarga] = useState(62.5);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [notaTreino, setNotaTreino] = useState("");

  const activePreset = FONT_PRESETS[presetId];
  const isCompactView = simulate360 || width <= 360;

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 90 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTickDecimo((prev) => (prev + 1) % 10);
    }, 180);
    return () => clearInterval(id);
  }, [timerRunning]);

  const handleSelectPreset = (id: FontPresetId) => {
    tatil.selecao();
    setPresetId(id);
  };

  const handleToggleSerie = (serieId: string) => {
    setSeries((prev) =>
      prev.map((item) => {
        if (item.id !== serieId) return item;
        const nextDone = !item.concluida;
        if (nextDone) tatil.sucesso();
        else tatil.leve();
        return { ...item, concluida: nextDone };
      })
    );
  };

  const handleUpdateSerie = (serieId: string, field: "carga" | "reps", val: string) => {
    setSeries((prev) => prev.map((item) => (item.id === serieId ? { ...item, [field]: val } : item)));
  };

  const handleDispararToast = () => {
    const backup = series;
    mostrarToast({
      message: "Série 4 removida do exercício",
      tone: "aviso",
      actionLabel: "Desfazer",
      onAction: () => {
        setSeries(backup);
        tatil.sucesso();
      },
    });
  };

  const header = (
    <View style={styles.topBar}>
      <BotaoVoltar onPress={() => navigation.goBack()} />
      <View style={styles.topBarTitles}>
        <Text variant="h3" tone="primary" numberOfLines={1}>
          Laboratório de Fontes
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {activePreset.code}: {activePreset.label}
        </Text>
      </View>

      <View style={styles.viewportToggle}>
        <Pressable
          onPress={() => {
            tatil.selecao();
            setSimulate360(false);
          }}
          style={[styles.viewportBtn, !simulate360 && styles.viewportBtnActive]}
        >
          <Text
            variant="label"
            tone={simulate360 ? "secondary" : "primary"}
            style={[styles.viewportText, !simulate360 && styles.viewportTextActive]}
          >
            Real
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            tatil.selecao();
            setSimulate360(true);
          }}
          style={[styles.viewportBtn, simulate360 && styles.viewportBtnActive]}
        >
          <Text
            variant="label"
            tone={!simulate360 ? "secondary" : "primary"}
            style={[styles.viewportText, simulate360 && styles.viewportTextActive]}
          >
            360dp
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <ScreenContainer scroll padded={!simulate360} header={header} maxWidth="none">
      <View style={styles.canvasFrameWrap}>
        <View style={simulate360 ? styles.canvasFrame360 : { width: "100%" }}>
          {simulate360 ? (
            <View style={styles.frameBanner}>
              <Text variant="kicker" tone="accent">
                SIMULAÇÃO 360DP ATIVA
              </Text>
              <Text variant="caption" tone="secondary" tabular>
                Tela real: {Math.round(width)}dp
              </Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="kicker" tone="secondary">
                SELETOR AO VIVO (AFETA O APP INTEIRO)
              </Text>
              <Text variant="caption" tone="accent">
                {activePreset.code}
              </Text>
            </View>

            <View style={styles.presetsGrid}>
              {FONT_PRESET_LIST.map((preset) => {
                const selected = preset.id === presetId;
                return (
                  <SurfaceCard
                    key={preset.id}
                    level={selected ? 2 : 1}
                    accent={selected ? "primary" : "none"}
                    onPress={() => handleSelectPreset(preset.id)}
                  >
                    <View style={styles.presetRow}>
                      <View style={styles.presetLeft}>
                        <View style={styles.presetBadgeRow}>
                          <Text variant="kicker" tone={selected ? "accent" : "muted"}>
                            {preset.code}
                          </Text>
                          {preset.recommended ? (
                            <View style={styles.recommendedPill}>
                              <Text variant="kicker" tone="pr" style={styles.recommendedText}>
                                RECOMENDAÇÃO N. 1
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text variant="h3" tone="primary" fontPresetOverride={preset.id} numberOfLines={1}>
                          {preset.label}
                        </Text>
                        <Text variant="caption" tone="secondary" fontPresetOverride={preset.id} numberOfLines={1}>
                          {preset.subtitle}
                        </Text>
                      </View>
                      <View style={[styles.radioOuter, selected && styles.radioOuterActive]}>
                        {selected ? <View style={styles.radioInner} /> : null}
                      </View>
                    </View>
                  </SurfaceCard>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text variant="kicker" tone="secondary">
              CARD DA HOME + STREAK + PR
            </Text>
            <SurfaceCard level={1} accent="primary">
              <View style={styles.homeTopRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="caption" tone="secondary" numberOfLines={1}>
                    Boa tarde, Vinícius
                  </Text>
                  <Text variant="h2" tone="primary" numberOfLines={1}>
                    Treino A • Peito e Tríceps
                  </Text>
                </View>
                <View style={styles.streakBadge}>
                  <Ionicons name="flame" size={14} color={tokens.brand.primary} />
                  <Text variant="label" tabular tone="accent">
                    7 dias
                  </Text>
                </View>
              </View>

              <View style={styles.prPill}>
                <Ionicons name="trophy" size={12} color={tokens.semantic.pr.color} />
                <Text variant="kicker" tone="pr">
                  PR RECENTE: SUPINO 65 KG (+2,5 KG)
                </Text>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricTile}>
                  <Text variant="kicker" tone="muted">
                    VOLUME
                  </Text>
                  <Text variant="metric" tabular tone="primary" numberOfLines={1} adjustsFontSizeToFit>
                    4.820 kg
                  </Text>
                </View>
                <View style={styles.metricTile}>
                  <Text variant="kicker" tone="muted">
                    EXERCÍCIOS
                  </Text>
                  <Text variant="metric" tabular tone="primary" numberOfLines={1} adjustsFontSizeToFit>
                    6 • 22 séries
                  </Text>
                </View>
              </View>

              <Botao
                title="Iniciar Treino de Hoje"
                variant="solid"
                size="lg"
                onPress={() => mostrarToast({ message: "Treino iniciado no modo laboratório", tone: "sucesso" })}
                iconRight={<Ionicons name="arrow-forward" size={18} color={tokens.brand.onPrimary} />}
              />
            </SurfaceCard>
          </View>

          <View style={styles.section}>
            <Text variant="kicker" tone="secondary">
              CRONÔMETRO DE DESCANSO (TESTE TABULAR-NUMS)
            </Text>
            <SurfaceCard level={1} accent="sucesso">
              <View style={styles.timerTopRow}>
                <Text variant="kicker" tone="sucesso">
                  DESCANSO ENTRE SÉRIES
                </Text>
                <Text variant="caption" tone="secondary">
                  {timerRunning ? "Rodando ao vivo" : "Pausado"}
                </Text>
              </View>

              <View style={styles.timerDisplayWrap}>
                <Text variant="timer" tabular tone="sucesso">
                  {formatTimer(secondsLeft)}
                </Text>
              </View>

              <View style={styles.timerStressRow}>
                <Text variant="bodySemiBold" tabular tone="secondary">
                  11:11.{tickDecimo}
                </Text>
                <Text variant="caption" tone="muted">
                  vs
                </Text>
                <Text variant="bodySemiBold" tabular tone="primary">
                  88:88.{9 - tickDecimo}
                </Text>
              </View>

              <View style={styles.timerActionsRow}>
                <Pressable
                  style={styles.timerActionBtn}
                  onPress={() => {
                    tatil.selecao();
                    setSecondsLeft((prev) => Math.max(0, prev - 15));
                  }}
                >
                  <Text variant="label" tabular tone="primary">
                    -15s
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.timerActionBtn, styles.timerActionBtnPrimary]}
                  onPress={() => {
                    tatil.leve();
                    setTimerRunning((prev) => !prev);
                  }}
                >
                  <Text variant="label" tone="accent">
                    {timerRunning ? "Pausar" : "Retomar"}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.timerActionBtn}
                  onPress={() => {
                    tatil.selecao();
                    setSecondsLeft((prev) => prev + 15);
                  }}
                >
                  <Text variant="label" tabular tone="primary">
                    +15s
                  </Text>
                </Pressable>
              </View>
            </SurfaceCard>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="kicker" tone="secondary">
                TABELA DE SÉRIES (ALVO 48DP + TABULAR)
              </Text>
              <View style={styles.prPill}>
                <Text variant="kicker" tone="pr">
                  PR +2,5 KG
                </Text>
              </View>
            </View>

            <SurfaceCard level={1}>
              <View style={styles.tableHeaderRow}>
                <View style={styles.colSerie}>
                  <Text variant="tableHeader" tone="muted">
                    SÉRIE
                  </Text>
                </View>
                <View style={styles.colAnterior}>
                  <Text variant="tableHeader" tone="muted">
                    ANTERIOR
                  </Text>
                </View>
                <View style={styles.colInput}>
                  <Text variant="tableHeader" tone="muted" style={{ textAlign: "center" }}>
                    KG
                  </Text>
                </View>
                <View style={styles.colInput}>
                  <Text variant="tableHeader" tone="muted" style={{ textAlign: "center" }}>
                    REPS
                  </Text>
                </View>
                <View style={styles.colCheck}>
                  <Text variant="tableHeader" tone="muted">
                    ✓
                  </Text>
                </View>
              </View>

              {series.map((serie, idx) => {
                const isAtiva = !serie.concluida && (idx === 0 || series[idx - 1].concluida);
                return (
                  <View
                    key={serie.id}
                    style={[
                      styles.tableRow,
                      isAtiva && styles.tableRowActive,
                      serie.concluida && styles.tableRowDone,
                    ]}
                  >
                    <View style={styles.colSerie}>
                      <Text
                        variant="tableCell"
                        tone={serie.isPr ? "pr" : serie.concluida ? "sucesso" : "primary"}
                      >
                        {serie.numero}
                      </Text>
                    </View>

                    <View style={styles.colAnterior}>
                      <Text
                        variant="tableCell"
                        tone="secondary"
                        style={{ fontSize: isCompactView ? 11.5 : 12.5 }}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.82}
                      >
                        {isCompactView ? serie.anteriorCompacto : serie.anterior}
                      </Text>
                    </View>

                    <View style={styles.colInput}>
                      <TextInput
                        variant="tableCell"
                        style={[styles.tableInput, serie.concluida && styles.tableInputDone]}
                        value={serie.carga}
                        onChangeText={(val) => handleUpdateSerie(serie.id, "carga", val)}
                        keyboardType="decimal-pad"
                        keyboardAppearance="dark"
                        editable={!serie.concluida}
                      />
                    </View>

                    <View style={styles.colInput}>
                      <TextInput
                        variant="tableCell"
                        style={[styles.tableInput, serie.concluida && styles.tableInputDone]}
                        value={serie.reps}
                        onChangeText={(val) => handleUpdateSerie(serie.id, "reps", val)}
                        keyboardType="number-pad"
                        keyboardAppearance="dark"
                        editable={!serie.concluida}
                      />
                    </View>

                    <View style={styles.colCheck}>
                      <Pressable
                        onPress={() => handleToggleSerie(serie.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: serie.concluida }}
                        style={[
                          styles.checkBtn,
                          isAtiva && styles.checkBtnActive,
                          serie.concluida && styles.checkBtnDone,
                        ]}
                      >
                        <Ionicons
                          name="checkmark"
                          size={20}
                          color={
                            serie.concluida
                              ? tokens.brand.onPrimary
                              : isAtiva
                                ? tokens.brand.onPrimary
                                : tokens.text.muted
                          }
                        />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </SurfaceCard>
          </View>

          <View style={styles.section}>
            <Text variant="kicker" tone="secondary">
              KIT DE PRIMITIVAS (CHIP, STEPPER, TOAST, SHEET)
            </Text>

            <SurfaceCard level={1}>
              <View style={styles.chipsWrap}>
                <Chip
                  label="Peito"
                  icon="barbell-outline"
                  selected={selectedChip === "peito"}
                  onPress={() => setSelectedChip("peito")}
                />
                <Chip
                  label="Progressão IA"
                  icon="sparkles-outline"
                  pro
                  selected={selectedChip === "ia"}
                  onPress={() => setSelectedChip("ia")}
                />
                <Chip
                  label="Atenção"
                  tone="aviso"
                  icon="alert-circle-outline"
                  selected={selectedChip === "aviso"}
                  onPress={() => setSelectedChip("aviso")}
                />
                <Chip label="Indisponível" disabled onPress={() => {}} />
              </View>

              <View style={{ marginTop: 16 }}>
                <Stepper
                  label="CARGA ALVO (SEGURE PARA REPETIR)"
                  value={stepperCarga}
                  onChange={setStepperCarga}
                  step={2.5}
                  min={0}
                  max={200}
                  unit="kg"
                />
              </View>

              <View style={[styles.buttonsStack, { marginTop: 16 }]}>
                <Botao title="Abrir Bottom Sheet (ResponsiveSheet)" variant="solid" onPress={() => setSheetVisible(true)} />
                <Botao title="Testar Toast com Desfazer" variant="primary" onPress={handleDispararToast} />
                <Botao title="Ação Secundária" variant="secondary" onPress={() => tatil.leve()} />
                <Botao title="Descartar Treino (Destrutivo)" variant="destrutivo" onPress={() => tatil.aviso()} />
              </View>
            </SurfaceCard>
          </View>

          <View style={styles.section}>
            <Text variant="kicker" tone="secondary">
              CARD 9:16 COM ESCALA FIXA (VIEW-SHOT SAFE)
            </Text>
            <FixedStoryPreview />
          </View>
        </View>
      </View>

      <ResponsiveSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        presentation="sheet"
        title="Ajustar Sessão"
        subtitle="Bottom Sheet oficial com SafeArea, ScrollView e teclado blindado."
        footer={
          <View style={styles.sheetFooterRow}>
            <View style={styles.flexOne}>
              <Botao title="Cancelar" variant="secondary" onPress={() => setSheetVisible(false)} />
            </View>
            <View style={styles.flexOne}>
              <Botao
                title="Confirmar"
                variant="solid"
                onPress={() => {
                  setSheetVisible(false);
                  mostrarToast({ message: "Preferências da sessão salvas", tone: "sucesso" });
                }}
              />
            </View>
          </View>
        }
      >
        <Text variant="label" tone="secondary">
          Observação da execução
        </Text>
        <TextInput
          style={styles.sheetInput}
          value={notaTreino}
          onChangeText={setNotaTreino}
          placeholder="Ex.: banco em 30 graus, pausa de 1s embaixo"
          placeholderTextColor={tokens.text.muted}
          keyboardAppearance="dark"
        />
        <Text variant="caption" tone="secondary">
          Mesmo com o teclado aberto ou em telas baixas como iPhone SE (667pt), o corpo rola internamente e o rodapé com os botões permanece sempre acessível.
        </Text>
      </ResponsiveSheet>
    </ScreenContainer>
  );
}
