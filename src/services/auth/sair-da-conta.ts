import { desativarPushDoDispositivo } from "../notificacoes/push";
import { supabase } from "../supabase";

type OpcoesSaida = Parameters<typeof supabase.auth.signOut>[0];

export async function sairDaConta(opcoes?: OpcoesSaida) {
  await desativarPushDoDispositivo();
  return supabase.auth.signOut(opcoes);
}
