import React, { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ExerciseMediaPlayer } from "../../../../../components/exercise/exercise-media-player";
import { Botao } from "../../../../../components/ui/botao";
import { ResponsiveSheet } from "../../../../../components/ui/responsive-sheet";
import { Text } from "../../../../../components/ui/text";
import type { ExercicioSessao, RascunhoSessao, TecnicaSerieSessao } from "../../../../../services/treino/sessao-ativa";
import { tokens } from "../../../../../theme/tokens";
import { styles } from "../styles";
import { ROTULO_TECNICA } from "./serie-row";

const OPCOES_TECNICA: { valor: TecnicaSerieSessao; titulo: string; descricao: string }[] = [
  { valor: "aquecimento", titulo: "Aquecimento", descricao: "Não entra no volume nem nos recordes." },
  { valor: "normal", titulo: "Normal", descricao: "Série de trabalho padrão." },
  { valor: "drop_set", titulo: "Drop set", descricao: "Carga reduzida logo após a série anterior." },
  { valor: "falha", titulo: "Até a falha", descricao: "Série levada até não conseguir mais repetições." },
];

function horaCurta(ms: number): string {
  const data = new Date(ms);
  return `${String(data.getHours()).padStart(2, "0")}:${String(data.getMinutes()).padStart(2, "0")}`;
}

export function TecnicaSheet({
  visible,
  atual,
  numero,
  onEscolher,
  onClose,
}: {
  visible: boolean;
  atual: TecnicaSerieSessao | null;
  numero: number | null;
  onEscolher: (tecnica: TecnicaSerieSessao) => void;
  onClose: () => void;
}) {
  return (
    <ResponsiveSheet visible={visible} onClose={onClose} title={numero ? `Tipo da série ${numero}` : "Tipo da série"}>
      <View style={styles.sheetAcoes}>
        {OPCOES_TECNICA.map((opcao) => {
          const rotulo = ROTULO_TECNICA[opcao.valor];
          const selecionada = atual === opcao.valor;
          return (
            <Pressable
              key={opcao.valor}
              onPress={() => onEscolher(opcao.valor)}
              accessibilityRole="button"
              accessibilityState={{ selected: selecionada }}
              style={({ pressed }) => [styles.opcaoLinha, selecionada && styles.opcaoLinhaSelecionada, pressed && styles.pressionado]}
            >
              <View style={[styles.serieBadge, { backgroundColor: rotulo ? rotulo.fundo : tokens.surfaces.surface3 }]}>
                <Text variant="tableCell" style={{ color: rotulo ? rotulo.cor : tokens.text.secondary }}>
                  {rotulo ? rotulo.sigla : "1"}
                </Text>
              </View>
              <View style={styles.opcaoTexto}>
                <Text variant="bodySemiBold" tone="primary">{opcao.titulo}</Text>
                <Text variant="caption" tone="secondary">{opcao.descricao}</Text>
              </View>
              {selecionada ? <Ionicons name="checkmark-circle" size={20} color={tokens.brand.primary} /> : null}
            </Pressable>
          );
        })}
      </View>
    </ResponsiveSheet>
  );
}

export function MidiaSheet({ exercicio, onClose }: { exercicio: ExercicioSessao | null; onClose: () => void }) {
  return (
    <ResponsiveSheet visible={Boolean(exercicio)} onClose={onClose} title={exercicio?.nome} subtitle={exercicio?.grupo_muscular}>
      {exercicio?.imagem_url ? (
        <View style={styles.midiaBox}>
          <ExerciseMediaPlayer
            url={exercicio.imagem_url}
            thumbnailUrl={exercicio.thumbnail_url}
            mode="expanded"
            isVideoActive
          />
        </View>
      ) : null}
    </ResponsiveSheet>
  );
}

export function SaidaSheet({
  visible,
  modo,
  manterTelaAcesa,
  onAlternarTela,
  onContinuar,
  onSairMantendo,
  onDescartar,
}: {
  visible: boolean;
  modo: "saida" | "menu";
  manterTelaAcesa: boolean;
  onAlternarTela: (valor: boolean) => void;
  onContinuar: () => void;
  onSairMantendo: () => void;
  onDescartar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);

  const continuar = () => {
    setConfirmando(false);
    onContinuar();
  };
  const sairMantendo = () => {
    setConfirmando(false);
    onSairMantendo();
  };
  const descartar = () => {
    setConfirmando(false);
    onDescartar();
  };

  const titulo = confirmando ? "Descartar este treino?" : modo === "saida" ? "Sair do treino?" : "Opções do treino";
  const subtitulo = confirmando
    ? "As séries desta sessão serão apagadas e não entram no histórico."
    : modo === "saida"
      ? "O treino fica salvo em aberto. Volte pela aba Hoje ou pela notificação."
      : undefined;

  return (
    <ResponsiveSheet
      visible={visible}
      onClose={continuar}
      presentation={modo === "saida" || confirmando ? "dialog" : "sheet"}
      title={titulo}
      subtitle={subtitulo}
    >
      {confirmando ? (
        <View style={styles.sheetAcoes}>
          <Botao title="Descartar de vez" variant="destrutivo" fullWidth onPress={descartar} />
          <Botao title="Voltar" variant="secondary" fullWidth onPress={() => setConfirmando(false)} />
        </View>
      ) : (
        <View style={styles.sheetAcoes}>
          {modo === "menu" ? (
            <View style={styles.opcaoLinha}>
              <Ionicons name="sunny-outline" size={20} color={tokens.brand.primary} />
              <View style={styles.opcaoTexto}>
                <Text variant="bodySemiBold" tone="primary">Manter tela acesa</Text>
                <Text variant="caption" tone="secondary">Evita a tela apagar durante o treino.</Text>
              </View>
              <Switch
                value={manterTelaAcesa}
                onValueChange={onAlternarTela}
                trackColor={{ false: tokens.surfaces.surface3, true: tokens.brand.primaryBorder }}
                thumbColor={manterTelaAcesa ? tokens.brand.primary : tokens.text.muted}
              />
            </View>
          ) : null}
          <Botao title="Continuar treinando" variant="solid" fullWidth onPress={continuar} />
          <Botao title="Sair e manter em aberto" variant="secondary" fullWidth onPress={sairMantendo} />
          <Botao title="Descartar treino" variant="destrutivo" fullWidth onPress={() => setConfirmando(true)} />
        </View>
      )}
    </ResponsiveSheet>
  );
}

export function PendentesSheet({
  quantidade,
  onMarcar,
  onIgnorar,
  onVoltar,
}: {
  quantidade: number;
  onMarcar: () => void;
  onIgnorar: () => void;
  onVoltar: () => void;
}) {
  const plural = quantidade === 1 ? "série" : "séries";
  return (
    <ResponsiveSheet
      visible={quantidade > 0}
      onClose={onVoltar}
      presentation="dialog"
      title={`${quantidade} ${plural} sem ✓`}
      subtitle="Você preencheu carga ou repetições mas não marcou como feita."
    >
      <View style={styles.sheetAcoes}>
        <Botao title="Marcar como feitas" variant="solid" fullWidth onPress={onMarcar} />
        <Botao title="Ignorar e finalizar" variant="secondary" fullWidth onPress={onIgnorar} />
        <Botao title="Voltar ao treino" variant="ghost" fullWidth onPress={onVoltar} />
      </View>
    </ResponsiveSheet>
  );
}

export function ConflitoSheet({
  conflito,
  onContinuar,
  onDescartar,
  onVoltar,
}: {
  conflito: RascunhoSessao | null;
  onContinuar: () => void;
  onDescartar: () => void;
  onVoltar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  return (
    <ResponsiveSheet
      visible={Boolean(conflito)}
      onClose={onVoltar}
      presentation="dialog"
      title={confirmando ? "Descartar o treino em aberto?" : "Você tem um treino em aberto"}
      subtitle={
        conflito
          ? confirmando
            ? `As séries do ${conflito.treinoNome} serão apagadas.`
            : `${conflito.treinoNome} · começou às ${horaCurta(conflito.iniciadoEm)}`
          : undefined
      }
      dismissOnBackdrop={false}
    >
      {confirmando ? (
        <View style={styles.sheetAcoes}>
          <Botao title="Descartar e começar este" variant="destrutivo" fullWidth onPress={onDescartar} />
          <Botao title="Voltar" variant="secondary" fullWidth onPress={() => setConfirmando(false)} />
        </View>
      ) : (
        <View style={styles.sheetAcoes}>
          <Botao title={`Continuar ${conflito?.treinoNome || "treino"}`} variant="solid" fullWidth onPress={onContinuar} />
          <Botao title="Descartar e começar este" variant="destrutivo" fullWidth onPress={() => setConfirmando(true)} />
          <Botao title="Agora não" variant="ghost" fullWidth onPress={onVoltar} />
        </View>
      )}
    </ResponsiveSheet>
  );
}
