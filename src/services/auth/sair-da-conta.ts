import { cancelarTodosLembretesLocais } from "../notificacoes/lembretes-locais";
import { desativarPushDoDispositivo } from "../notificacoes/push";
import { supabase } from "../supabase";
import { useSessaoAtiva } from "../treino/sessao-ativa";

type OpcoesSaida = Parameters<typeof supabase.auth.signOut>[0];

export async function sairDaConta(opcoes?: OpcoesSaida) {
  await desativarPushDoDispositivo();
  await cancelarTodosLembretesLocais().catch(() => undefined);
  await useSessaoAtiva.getState().descartar();
  return supabase.auth.signOut(opcoes);
}
