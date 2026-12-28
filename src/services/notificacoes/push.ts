import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { AppState, Platform } from "react-native";
import { supabase } from "../supabase";

const CHAVE_TOKEN_LOCAL = "@matchtrainer:push-token";
const LIMITE_DESATIVACAO_MS = 4000;

export interface DestinoPush {
  screen: string;
  params: Record<string, unknown>;
}

const CANAIS_ANDROID: { id: string; nome: string; importancia: AndroidImportance }[] = [
  { id: "match", nome: "Match e propostas", importancia: AndroidImportance.HIGH },
  { id: "chat", nome: "Mensagens do chat", importancia: AndroidImportance.HIGH },
  { id: "treinos", nome: "Treinos", importancia: AndroidImportance.DEFAULT },
  { id: "financeiro", nome: "Financeiro", importancia: AndroidImportance.DEFAULT },
  { id: "geral", nome: "Avisos gerais", importancia: AndroidImportance.DEFAULT },
];

const CANAIS_LOCAIS_ANDROID: { id: string; nome: string; importancia: AndroidImportance; som: string | null; vibracao: number[] | null }[] = [
  { id: "descanso", nome: "Fim do descanso", importancia: AndroidImportance.HIGH, som: "default", vibracao: [0, 400, 200, 400] },
  { id: "treino_ativo", nome: "Treino em andamento", importancia: AndroidImportance.LOW, som: null, vibracao: null },
];

export const TIPOS_LOCAIS_SILENCIOSOS_EM_USO = new Set(["descanso", "treino_ativo", "treino_aberto"]);

let configurado = false;
let registroEmAndamento: Promise<void> | null = null;
let canaisCriados: Promise<void> | null = null;

export function configurarNotificacoes() {
  if (configurado) return;
  configurado = true;
  Notifications.setNotificationHandler({
    handleNotification: async (notificacao) => {
      const tipoLocal = notificacao.request.content.data?.local;
      const silenciar =
        typeof tipoLocal === "string" && TIPOS_LOCAIS_SILENCIOSOS_EM_USO.has(tipoLocal) && AppState.currentState === "active";
      return {
        shouldShowBanner: !silenciar,
        shouldShowList: !silenciar,
        shouldPlaySound: !silenciar,
        shouldSetBadge: false,
      };
    },
  });
}

async function criarCanaisAndroid() {
  if (Platform.OS !== "android") return;
  await Promise.all([
    ...CANAIS_ANDROID.map((canal) =>
      Notifications.setNotificationChannelAsync(canal.id, {
        name: canal.nome,
        importance: canal.importancia,
        lightColor: "#FF6B00",
        vibrationPattern: [0, 250, 250, 250],
        sound: "default",
      })
    ),
    ...CANAIS_LOCAIS_ANDROID.map((canal) =>
      Notifications.setNotificationChannelAsync(canal.id, {
        name: canal.nome,
        importance: canal.importancia,
        lightColor: "#FF6B00",
        vibrationPattern: canal.vibracao,
        enableVibrate: canal.vibracao !== null,
        sound: canal.som,
        showBadge: false,
      })
    ),
  ]);
}

export function garantirCanaisAndroid(): Promise<void> {
  if (!canaisCriados) {
    canaisCriados = criarCanaisAndroid().catch(() => {
      canaisCriados = null;
    });
  }
  return canaisCriados;
}

async function registrar() {
  if (Platform.OS !== "android" && Platform.OS !== "ios") return;
  if (!Device.isDevice) return;

  await garantirCanaisAndroid();

  const atual = await Notifications.getPermissionsAsync();
  let status = atual.status;
  if (status !== "granted" && atual.canAskAgain) {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== "granted") return;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return;

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.rpc("registrar_push_token", { p_token: token, p_plataforma: Platform.OS });
  if (error) throw error;
  await AsyncStorage.setItem(CHAVE_TOKEN_LOCAL, token);
}

export function registrarPushDoDispositivo(): Promise<void> {
  if (!registroEmAndamento) {
    registroEmAndamento = registrar().finally(() => {
      registroEmAndamento = null;
    });
  }
  return registroEmAndamento;
}

async function desativar() {
  const token = await AsyncStorage.getItem(CHAVE_TOKEN_LOCAL);
  if (!token) return;
  await supabase
    .from("user_push_tokens")
    .update({ ativo: false, atualizado_em: new Date().toISOString() })
    .eq("token", token);
  await AsyncStorage.removeItem(CHAVE_TOKEN_LOCAL);
}

export async function desativarPushDoDispositivo(): Promise<void> {
  await Promise.race([
    desativar().catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, LIMITE_DESATIVACAO_MS)),
  ]);
}

function extrairDestino(resposta: Notifications.NotificationResponse | null): DestinoPush | null {
  const dados = resposta?.notification?.request?.content?.data as Record<string, unknown> | undefined;
  const screen = typeof dados?.screen === "string" ? dados.screen : "";
  if (!screen) return null;
  const params = dados?.params && typeof dados.params === "object" ? (dados.params as Record<string, unknown>) : {};
  return { screen, params };
}

export function ouvirToquesEmNotificacoes(aoTocar: (destino: DestinoPush) => void): () => void {
  const tratados = new Set<string>();

  const tratar = (resposta: Notifications.NotificationResponse | null) => {
    if (!resposta) return;
    if (resposta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = resposta.notification.request.identifier;
    if (tratados.has(id)) return;
    tratados.add(id);
    const destino = extrairDestino(resposta);
    if (destino) aoTocar(destino);
  };

  tratar(Notifications.getLastNotificationResponse());
  const assinatura = Notifications.addNotificationResponseReceivedListener(tratar);

  return () => assinatura.remove();
}

export async function enviarLembreteRecebimento(
  ref: { mensalidadeId: string } | { planoId: string }
): Promise<{ ok: boolean; enviados: number; erro?: string }> {
  const corpo = "mensalidadeId" in ref ? { mensalidade_id: ref.mensalidadeId } : { plano_id: ref.planoId };
  const { data, error } = await supabase.functions.invoke("enviar-push", {
    body: { tipo: "lembrete_recebimento", ref: corpo },
  });
  if (error) return { ok: false, enviados: 0, erro: "Não foi possível enviar o lembrete agora." };
  return { ok: Boolean(data?.ok), enviados: Number(data?.enviados) || 0, erro: data?.error };
}
