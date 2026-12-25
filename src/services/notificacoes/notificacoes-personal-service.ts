import { supabase } from "../supabase";

export type TipoNotificacaoPersonal = "ENCERRAMENTO_SOLICITADO" | "ENCERRAMENTO_IMEDIATO_24H";

export interface NotificacaoPersonal {
  id: string;
  personal_id: string;
  conexao_id: string;
  tipo: TipoNotificacaoPersonal;
  titulo: string;
  mensagem: string;
  lida_em: string | null;
  criado_em: string;
}

const COLUNAS = "id, personal_id, conexao_id, tipo, titulo, mensagem, lida_em, criado_em";
const LIMITE = 100;

let sequenciaCanal = 0;

export async function listarNotificacoesPersonal(personalId: string): Promise<NotificacaoPersonal[]> {
  const { data, error } = await supabase
    .from("notificacoes_personal")
    .select(COLUNAS)
    .eq("personal_id", personalId)
    .order("criado_em", { ascending: false })
    .limit(LIMITE);

  if (error) throw error;
  return (data || []) as NotificacaoPersonal[];
}

export async function marcarNotificacoesComoLidas(ids: string[], lidaEm: string): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from("notificacoes_personal")
    .update({ lida_em: lidaEm })
    .in("id", ids)
    .is("lida_em", null);

  if (error) throw error;
}

export async function buscarConexaoDaNotificacao(conexaoId: string) {
  const { data, error } = await supabase
    .from("conexoes")
    .select("id, status, usuarios(*)")
    .eq("id", conexaoId)
    .maybeSingle();

  if (error) throw error;
  const aluno: any = Array.isArray(data?.usuarios) ? data?.usuarios[0] : data?.usuarios;
  if (!data || !aluno) return null;
  return { conexaoId: String(data.id), status: String(data.status), aluno };
}

export function assinarNotificacoesPersonal(
  personalId: string,
  aoMudar: (notificacao: NotificacaoPersonal, nova: boolean) => void,
  aoConectar: () => void
): () => void {
  sequenciaCanal += 1;
  const canal = supabase
    .channel(`notificacoes_personal_${personalId}_${sequenciaCanal}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notificacoes_personal", filter: `personal_id=eq.${personalId}` },
      (payload) => aoMudar(payload.new as NotificacaoPersonal, true)
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "notificacoes_personal", filter: `personal_id=eq.${personalId}` },
      (payload) => aoMudar(payload.new as NotificacaoPersonal, false)
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") aoConectar();
    });

  return () => {
    supabase.removeChannel(canal);
  };
}
