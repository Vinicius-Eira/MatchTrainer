import React from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text } from "../../../../components/ui/text";
import { theme } from "../../../../theme/theme";
import { leituraStyles as styles, COR_SIM, COR_NAO, COR_PENDENTE } from "./leitura-styles";
import {
  calcularProgressoAnamnese,
  obterChavePergunta,
  obterRespostaPergunta,
  temRespostaValida,
} from "./anamnese-progress";

type LeituraRespostasProps = {
  titulo: string;
  perguntas: any[];
  respostas: Record<string, any>;
  alunoNome?: string;
  statusQuestionario: string | null;
  enviadoEm: string | null;
  respondidoEm: string | null;
  carregando: boolean;
  semQuestionario: boolean;
  bottomPadding: number;
  onVoltar: () => void;
};

const TIPO_INFO: Record<string, { label: string; icone: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  texto: { label: "Texto livre", icone: "text" },
  booleano: { label: "Sim / Não", icone: "toggle-switch-outline" },
  sim_nao: { label: "Sim / Não", icone: "toggle-switch-outline" },
  multipla: { label: "Opções", icone: "format-list-checks" },
};

const doisDigitos = (n: number) => String(n).padStart(2, "0");

const formatarData = (iso: string | null) => {
  if (!iso) return null;
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return null;
  return `${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)}/${data.getFullYear()}`;
};

const normalizarSimNao = (valor: any): "sim" | "nao" | null => {
  const texto = String(valor).trim().toLowerCase();
  if (["sim", "true", "yes"].includes(texto)) return "sim";
  if (["não", "nao", "false", "no"].includes(texto)) return "nao";
  return null;
};

function RespostaFormatada({ pergunta, valor, pendente }: { pergunta: any; valor: any; pendente: boolean }) {
  if (!temRespostaValida(valor)) {
    return (
      <View style={styles.semResposta}>
        <Ionicons
          name={pendente ? "time-outline" : "remove-circle-outline"}
          size={15}
          color={theme.colors.primary}
        />
        <Text style={styles.semRespostaText}>{pendente ? "Aguardando resposta do aluno" : "Sem resposta registrada"}</Text>
      </View>
    );
  }

  if (pergunta.tipo === "booleano" || pergunta.tipo === "sim_nao") {
    const simNao = normalizarSimNao(valor);
    if (simNao) {
      const cor = simNao === "sim" ? COR_SIM : COR_NAO;
      return (
        <View style={[styles.boolBadge, { backgroundColor: `${cor}14`, borderColor: `${cor}66` }]}>
          <Ionicons name={simNao === "sim" ? "checkmark-circle" : "close-circle"} size={16} color={cor} />
          <Text style={[styles.boolBadgeText, { color: cor }]}>{simNao === "sim" ? "Sim" : "Não"}</Text>
        </View>
      );
    }
  }

  if (pergunta.tipo === "multipla") {
    const selecionadas: string[] = (Array.isArray(valor) ? valor : [valor]).map((item: any) => String(item));
    const totalOpcoes = Array.isArray(pergunta.opcoes) ? pergunta.opcoes.filter(Boolean).length : 0;
    return (
      <View>
        <View style={styles.chipsWrap}>
          {selecionadas.map((opcao, idx) => (
            <View key={`${opcao}-${idx}`} style={styles.chip}>
              <Ionicons name="checkmark" size={13} color={theme.colors.primary} />
              <Text style={styles.chipText}>{opcao}</Text>
            </View>
          ))}
        </View>
        {totalOpcoes > 0 ? (
          <Text style={styles.chipsCaption}>
            {selecionadas.length} de {totalOpcoes} {totalOpcoes === 1 ? "opção" : "opções"}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.textoBloco}>
      <Text style={styles.textoResposta}>{String(valor)}</Text>
    </View>
  );
}

export function LeituraRespostas({
  titulo,
  perguntas,
  respostas,
  alunoNome,
  statusQuestionario,
  enviadoEm,
  respondidoEm,
  carregando,
  semQuestionario,
  bottomPadding,
  onVoltar,
}: LeituraRespostasProps) {
  if (carregando) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={styles.centerStateText}>Carregando respostas...</Text>
      </View>
    );
  }

  const primeiroNome = alunoNome?.trim().split(" ")[0];

  if (semQuestionario) {
    return (
      <View style={styles.centerState}>
        <View style={styles.emptyIconRing}>
          <MaterialCommunityIcons name="clipboard-text-off-outline" size={32} color={theme.colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>Nenhuma anamnese enviada</Text>
        <Text style={styles.emptyDesc}>
          Configure e envie o questionário para que {primeiroNome || "o aluno"} possa responder. As respostas aparecem aqui.
        </Text>
        <TouchableOpacity style={styles.btnOutline} onPress={onVoltar} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={16} color={theme.colors.primary} />
          <Text style={styles.btnOutlineText}>Voltar à ficha</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { perguntasAtivas, total, respondidas, progresso, completo } = calcularProgressoAnamnese(
    perguntas,
    respostas
  );
  const pendente = statusQuestionario !== "respondido" && statusQuestionario !== "concluido";
  const dataEnvio = formatarData(enviadoEm);
  const dataResposta = formatarData(respondidoEm);
  const corStatus = pendente ? COR_PENDENTE : COR_SIM;
  const corProgresso = completo ? COR_SIM : theme.colors.primary;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
    >
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.headerIcon}>
            <MaterialCommunityIcons name="clipboard-text-search-outline" size={22} color={theme.colors.primary} />
          </View>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerKicker}>FORMULÁRIO</Text>
            <Text style={styles.headerTitle} numberOfLines={2}>
              {titulo}
            </Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: `${corStatus}14`, borderColor: `${corStatus}55` }]}>
            <Ionicons name={pendente ? "time-outline" : "checkmark-circle"} size={12} color={corStatus} />
            <Text style={[styles.statusPillText, { color: corStatus }]}>{pendente ? "Pendente" : "Respondida"}</Text>
          </View>
        </View>

        <View style={styles.alunoRow}>
          <Ionicons name="person-circle-outline" size={18} color={theme.colors.textSecondary} />
          <Text style={styles.alunoNome} numberOfLines={1}>
            {alunoNome || "Aluno"}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Enviado em</Text>
            <Text style={styles.metaValue}>{dataEnvio || "Sem data"}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>{pendente ? "Situação" : "Respondido em"}</Text>
            <Text style={[styles.metaValue, pendente && { color: COR_PENDENTE }]}>
              {pendente ? "Aguardando aluno" : dataResposta || "Sem data"}
            </Text>
          </View>
        </View>

        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Perguntas respondidas</Text>
          <Text style={styles.progressValue}>
            <Text style={[styles.progressValueStrong, completo && { color: COR_SIM }]}>{respondidas}</Text> de {total} ·{" "}
            <Text style={[styles.progressPercentText, { color: corProgresso }]}>{progresso}%</Text>
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progresso}%`, backgroundColor: corProgresso }]} />
        </View>
      </View>

      {pendente ? (
        <View style={styles.pendingBanner}>
          <Ionicons name="hourglass-outline" size={18} color={COR_PENDENTE} />
          <View style={styles.pendingTextCol}>
            <Text style={styles.pendingTitle}>Formulário aguardando resposta</Text>
            <Text style={styles.pendingText}>
              {primeiroNome || "O aluno"} ainda não finalizou o questionário. As respostas aparecem aqui assim que forem enviadas.
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeaderTitle}>Respostas do Formulário</Text>
        <View style={styles.sectionHeaderBadge}>
          <Text style={styles.sectionHeaderBadgeText}>
            {respondidas}/{total}
          </Text>
        </View>
      </View>

      {total === 0 ? (
        <View style={styles.emptyListBox}>
          <Ionicons name="help-circle-outline" size={16} color={theme.colors.primary} />
          <Text style={styles.semRespostaText}>Este formulário não possui perguntas.</Text>
        </View>
      ) : null}

      <View style={styles.lista}>
        {perguntasAtivas.map((pergunta: any, index: number) => {
          const chave = obterChavePergunta(pergunta, index);
          const valor = obterRespostaPergunta(respostas, pergunta, index);
          const respondida = temRespostaValida(valor);
          const tipo = TIPO_INFO[pergunta.tipo] || TIPO_INFO.texto;
          return (
            <View key={chave} style={[styles.qCard, !respondida && styles.qCardVazio]}>
              <View style={styles.qTopRow}>
                <View style={styles.qIndexBadge}>
                  <Text style={styles.qIndex}>{doisDigitos(index + 1)}</Text>
                </View>
                <View style={styles.qTypeTag}>
                  <MaterialCommunityIcons name={tipo.icone} size={12} color={theme.colors.textSecondary} />
                  <Text style={styles.qTypeText}>{tipo.label}</Text>
                </View>
                {pergunta.obrigatorio ? <Text style={styles.qObrigatorio}>Obrigatória</Text> : null}
              </View>
              <Text style={styles.qEnunciado}>{pergunta.pergunta}</Text>
              <View style={styles.qResposta}>
                <RespostaFormatada pergunta={pergunta} valor={valor} pendente={pendente} />
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
