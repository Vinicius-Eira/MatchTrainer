import * as Notifications from "expo-notifications";
import { AndroidNotificationPriority, SchedulableTriggerInputTypes } from "expo-notifications";
import { Platform } from "react-native";
import { inicioDaSemana } from "../../domain/training-engine/habito";
import { garantirCanaisAndroid } from "./push";

const CANAL_DESCANSO = "descanso";
const CANAL_TREINO_ATIVO = "treino_ativo";
const CANAL_TREINOS = "treinos";

const ID_DESCANSO = "mt-local-descanso";
const ID_TREINO_ATIVO = "mt-local-treino-ativo";
const ID_TREINO_ABERTO = "mt-local-treino-aberto";
const ID_HORARIO_HABITUAL = "mt-local-horario-habitual";
const ID_META_SEMANAL = "mt-local-meta-semanal";

const ATRASO_TREINO_ABERTO_MS = 90 * 60 * 1000;

export interface DestinoSessao {
  treinoId: string;
  conexaoId: string | null;
}

function plataformaSuportada(): boolean {
  return Platform.OS === "android" || Platform.OS === "ios";
}

async function podeNotificar(): Promise<boolean> {
  if (!plataformaSuportada()) return false;
  try {
    const permissao = await Notifications.getPermissionsAsync();
    return permissao.status === "granted";
  } catch {
    return false;
  }
}

async function cancelar(id: string) {
  if (!plataformaSuportada()) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
}

async function remover(id: string) {
  if (!plataformaSuportada()) return;
  await cancelar(id);
  await Notifications.dismissNotificationAsync(id).catch(() => undefined);
}

async function agendar(
  id: string,
  content: Notifications.NotificationContentInput,
  trigger: Notifications.NotificationTriggerInput
) {
  if (!(await podeNotificar())) return;
  await garantirCanaisAndroid();
  await cancelar(id);
  await Notifications.scheduleNotificationAsync({ identifier: id, content, trigger }).catch(() => undefined);
}

function horaCurta(ms: number): string {
  const data = new Date(ms);
  return `${String(data.getHours()).padStart(2, "0")}:${String(data.getMinutes()).padStart(2, "0")}`;
}

function dadosDaSessao(tipo: string, destino: DestinoSessao) {
  return {
    local: tipo,
    screen: "WorkoutSession",
    params: { treinoId: destino.treinoId, conexaoId: destino.conexaoId, retomar: true },
  };
}

export async function agendarFimDescanso(fimEm: number, nomeExercicio: string, destino: DestinoSessao) {
  if (fimEm - Date.now() < 3000) {
    await remover(ID_DESCANSO);
    return;
  }
  await agendar(
    ID_DESCANSO,
    {
      title: "Descanso encerrado",
      body: `Hora da próxima série de ${nomeExercicio}.`,
      sound: "default",
      priority: AndroidNotificationPriority.HIGH,
      data: dadosDaSessao("descanso", destino),
    },
    { type: SchedulableTriggerInputTypes.DATE, date: fimEm, channelId: CANAL_DESCANSO }
  );
}

export async function cancelarFimDescanso() {
  await remover(ID_DESCANSO);
}

export async function mostrarTreinoAtivo(nomeTreino: string, iniciadoEm: number, destino: DestinoSessao) {
  await agendar(
    ID_TREINO_ATIVO,
    {
      title: `${nomeTreino} em andamento`,
      body: `Começou às ${horaCurta(iniciadoEm)}. Toque para voltar ao treino.`,
      sound: false,
      sticky: true,
      autoDismiss: false,
      priority: AndroidNotificationPriority.LOW,
      data: dadosDaSessao("treino_ativo", destino),
    },
    { channelId: CANAL_TREINO_ATIVO }
  );
}

export async function ocultarTreinoAtivo() {
  await remover(ID_TREINO_ATIVO);
}

export async function agendarTreinoEmAberto(ultimaSerieEm: number, nomeTreino: string, destino: DestinoSessao) {
  const quando = ultimaSerieEm + ATRASO_TREINO_ABERTO_MS;
  if (quando <= Date.now()) {
    await remover(ID_TREINO_ABERTO);
    return;
  }
  await agendar(
    ID_TREINO_ABERTO,
    {
      title: "Seu treino ficou aberto",
      body: `${nomeTreino}: finalize para salvar no histórico. Ele fecha no horário da última série.`,
      sound: "default",
      data: dadosDaSessao("treino_aberto", destino),
    },
    { type: SchedulableTriggerInputTypes.DATE, date: quando, channelId: CANAL_TREINOS }
  );
}

export async function cancelarLembretesDaSessao() {
  await Promise.all([remover(ID_DESCANSO), remover(ID_TREINO_ABERTO), remover(ID_TREINO_ATIVO)]);
}

export async function agendarHorarioHabitual(
  horario: { hora: number; minuto: number } | null,
  nomeTreino: string | null,
  jaTreinouHoje: boolean,
  agora: Date = new Date()
) {
  if (!horario) {
    await cancelar(ID_HORARIO_HABITUAL);
    return;
  }
  const alvo = new Date(agora);
  alvo.setHours(horario.hora, horario.minuto, 0, 0);
  if (jaTreinouHoje || alvo.getTime() <= agora.getTime() + 60 * 1000) {
    alvo.setDate(alvo.getDate() + 1);
  }
  await agendar(
    ID_HORARIO_HABITUAL,
    {
      title: "Hora do treino",
      body: nomeTreino ? `${nomeTreino} está pronto. Um toque e você já começa.` : "Sua rotina está pronta. Um toque e você já começa.",
      sound: "default",
      data: { local: "habito", screen: "AlunoDashboard", params: { modoAutonomo: true } },
    },
    { type: SchedulableTriggerInputTypes.DATE, date: alvo.getTime(), channelId: CANAL_TREINOS }
  );
}

export async function agendarMetaEmRisco(meta: number, feitosNaSemana: number, agora: Date = new Date()) {
  const faltam = Math.max(0, meta - feitosNaSemana);
  const sabado = inicioDaSemana(agora);
  sabado.setDate(sabado.getDate() + 5);
  sabado.setHours(18, 0, 0, 0);
  if (faltam === 0 || faltam > 2 || sabado.getTime() <= agora.getTime()) {
    await cancelar(ID_META_SEMANAL);
    return;
  }
  await agendar(
    ID_META_SEMANAL,
    {
      title: "Meta da semana em risco",
      body:
        faltam === 1
          ? `Falta 1 treino para bater sua meta de ${meta}. Dá tempo até domingo.`
          : `Faltam ${faltam} treinos para bater sua meta de ${meta}. Dá tempo até domingo.`,
      sound: "default",
      data: { local: "meta", screen: "AlunoDashboard", params: { modoAutonomo: true } },
    },
    { type: SchedulableTriggerInputTypes.DATE, date: sabado.getTime(), channelId: CANAL_TREINOS }
  );
}

export async function cancelarLembretesDoAutonomo() {
  await Promise.all([cancelar(ID_HORARIO_HABITUAL), cancelar(ID_META_SEMANAL)]);
}

export async function cancelarTodosLembretesLocais() {
  await Promise.all([cancelarLembretesDaSessao(), cancelarLembretesDoAutonomo()]);
}
