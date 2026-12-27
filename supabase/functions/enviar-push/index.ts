import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CHAVE_PUBLICA, CHAVE_SECRETA } from "../_shared/chaves.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const EXPO_ACCESS_TOKEN = Deno.env.get("EXPO_ACCESS_TOKEN") ?? "";
const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTERVALO_LEMBRETE_MS = 12 * 60 * 60 * 1000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Canal = "match" | "chat" | "treinos" | "financeiro" | "geral";

type TipoPush =
  | "novo_match"
  | "match_confirmado"
  | "proposta_recebida"
  | "convite_avaliacao"
  | "aviso_encerramento"
  | "nova_mensagem"
  | "novo_treino"
  | "treino_concluido"
  | "nova_avaliacao"
  | "lembrete_recebimento";

const TIPOS_INTERNOS = new Set<TipoPush>([
  "novo_match",
  "match_confirmado",
  "proposta_recebida",
  "convite_avaliacao",
  "aviso_encerramento",
  "nova_mensagem",
  "novo_treino",
  "treino_concluido",
  "nova_avaliacao",
]);

interface Conteudo {
  titulo: string;
  corpo: string;
  canal: Canal;
  screen: string;
  params: Record<string, unknown>;
}

interface Pedido {
  tipo: TipoPush;
  destinatarioId: string;
  ref: Record<string, unknown>;
}

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

function uuid(valor: unknown): string | null {
  const v = texto(valor);
  return UUID_REGEX.test(v) ? v : null;
}

function primeiroNome(nome: unknown, padrao: string): string {
  const v = texto(nome);
  return v ? v.split(/\s+/)[0] : padrao;
}

function resumir(valor: unknown, limite: number): string {
  const v = texto(valor).replace(/\s+/g, " ");
  return v.length > limite ? `${v.slice(0, limite - 1)}…` : v;
}

async function buscarAluno(admin: SupabaseClient, id: string | null) {
  if (!id) return null;
  const { data } = await admin.from("usuarios").select("id, nome, foto_url").eq("id", id).maybeSingle();
  return data;
}

async function buscarPersonal(admin: SupabaseClient, id: string | null) {
  if (!id) return null;
  const { data } = await admin.from("personals").select("id, nome, foto_url").eq("id", id).maybeSingle();
  return data;
}

async function buscarConexao(admin: SupabaseClient, id: string | null) {
  if (!id) return null;
  const { data } = await admin
    .from("conexoes")
    .select("id, usuario_id, personal_id, status")
    .eq("id", id)
    .maybeSingle();
  return data;
}

async function montarConteudo(admin: SupabaseClient, pedido: Pedido): Promise<Conteudo | null> {
  const { tipo, destinatarioId, ref } = pedido;

  if (tipo === "novo_match" || tipo === "match_confirmado") {
    const conexao = await buscarConexao(admin, uuid(ref.conexao_id));
    if (!conexao || conexao.personal_id !== destinatarioId) return null;
    const aluno = await buscarAluno(admin, conexao.usuario_id);
    const nome = primeiroNome(aluno?.nome, "Um aluno");
    return tipo === "novo_match"
      ? {
          titulo: "Novo Match! 🔥",
          corpo: `${nome} quer treinar com você. Responda rápido para fechar a parceria.`,
          canal: "match",
          screen: "VisaoAluno",
          params: { conexaoId: conexao.id },
        }
      : {
          titulo: "Contrato assinado! 🤝",
          corpo: `${nome} aceitou sua proposta. A parceria está ativa.`,
          canal: "match",
          screen: "VisaoAluno",
          params: { conexaoId: conexao.id },
        };
  }

  if (tipo === "proposta_recebida") {
    const conexao = await buscarConexao(admin, uuid(ref.conexao_id));
    if (!conexao || conexao.usuario_id !== destinatarioId) return null;
    const personal = await buscarPersonal(admin, conexao.personal_id);
    return {
      titulo: "Você recebeu uma proposta! 📄",
      corpo: `${primeiroNome(personal?.nome, "Seu personal")} enviou uma proposta de parceria. Confira os detalhes.`,
      canal: "match",
      screen: "AlunoDashboard",
      params: {},
    };
  }

  if (tipo === "convite_avaliacao") {
    const conexao = await buscarConexao(admin, uuid(ref.conexao_id));
    if (!conexao || conexao.usuario_id !== destinatarioId) return null;
    const personal = await buscarPersonal(admin, conexao.personal_id);
    return {
      titulo: "Parceria encerrada",
      corpo: `Como foi treinar com ${primeiroNome(personal?.nome, "seu personal")}? Deixe sua avaliação.`,
      canal: "geral",
      screen: "AvaliarPersonal",
      params: {
        personalId: conexao.personal_id,
        nomePersonal: personal?.nome ?? "",
        fotoPersonal: personal?.foto_url ?? null,
      },
    };
  }

  if (tipo === "aviso_encerramento") {
    const id = uuid(ref.notificacao_id);
    if (!id) return null;
    const { data } = await admin
      .from("notificacoes_personal")
      .select("personal_id, titulo, mensagem")
      .eq("id", id)
      .maybeSingle();
    if (!data || data.personal_id !== destinatarioId) return null;
    return {
      titulo: resumir(data.titulo, 60) || "Aviso de parceria",
      corpo: resumir(data.mensagem, 160),
      canal: "geral",
      screen: "NotificacoesPersonal",
      params: {},
    };
  }

  if (tipo === "nova_mensagem") {
    const mensagemId = uuid(ref.mensagem_id);
    if (!mensagemId) return null;
    const { data: mensagem } = await admin
      .from("mensagens")
      .select("conexao_id, remetente_id, conteudo")
      .eq("id", mensagemId)
      .maybeSingle();
    if (!mensagem) return null;
    const conexao = await buscarConexao(admin, mensagem.conexao_id);
    if (!conexao) return null;
    const destinoEhPersonal = conexao.personal_id === destinatarioId;
    if (!destinoEhPersonal && conexao.usuario_id !== destinatarioId) return null;
    if (mensagem.remetente_id === destinatarioId) return null;
    const outro = destinoEhPersonal
      ? await buscarAluno(admin, conexao.usuario_id)
      : await buscarPersonal(admin, conexao.personal_id);
    return {
      titulo: texto(outro?.nome) || "Nova mensagem",
      corpo: resumir(mensagem.conteudo, 140) || "Você recebeu uma nova mensagem.",
      canal: "chat",
      screen: "Chat",
      params: {
        conexaoId: conexao.id,
        nomeOutro: outro?.nome ?? "",
        fotoOutro: outro?.foto_url ?? null,
        tipoUsuarioLogado: destinoEhPersonal ? "personal" : "aluno",
      },
    };
  }

  if (tipo === "novo_treino") {
    const programId = uuid(ref.program_id);
    if (!programId) return null;
    const { data: programa } = await admin
      .from("training_programs")
      .select("id, name, personal_id, student_id")
      .eq("id", programId)
      .maybeSingle();
    if (!programa || programa.student_id !== destinatarioId) return null;
    const { data: conexao } = await admin
      .from("conexoes")
      .select("id")
      .eq("personal_id", programa.personal_id)
      .eq("usuario_id", destinatarioId)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    const personal = await buscarPersonal(admin, programa.personal_id);
    return {
      titulo: "Treino novo na área! 💪",
      corpo: `${primeiroNome(personal?.nome, "Seu personal")} publicou "${resumir(programa.name, 60) || "um novo treino"}" para você.`,
      canal: "treinos",
      screen: "WorkoutList",
      params: conexao ? { conexaoId: conexao.id } : {},
    };
  }

  if (tipo === "treino_concluido") {
    const conexao = await buscarConexao(admin, uuid(ref.conexao_id));
    if (!conexao || conexao.personal_id !== destinatarioId) return null;
    const aluno = await buscarAluno(admin, conexao.usuario_id);
    return {
      titulo: "Treino concluído ✅",
      corpo: `${primeiroNome(aluno?.nome, "Seu aluno")} acabou de finalizar um treino. Veja o desempenho.`,
      canal: "treinos",
      screen: "VisaoAluno",
      params: { conexaoId: conexao.id },
    };
  }

  if (tipo === "nova_avaliacao") {
    const id = uuid(ref.avaliacao_id);
    if (!id) return null;
    const { data } = await admin.from("avaliacoes").select("personal_id, nota").eq("id", id).maybeSingle();
    if (!data || data.personal_id !== destinatarioId) return null;
    const nota = Number(data.nota) || 0;
    return {
      titulo: "Nova avaliação recebida ⭐",
      corpo: `Você recebeu uma avaliação de ${nota} ${nota === 1 ? "estrela" : "estrelas"}.`,
      canal: "geral",
      screen: "Avaliacoes",
      params: {},
    };
  }

  return null;
}

interface Lembrete {
  alunoId: string;
  referenciaId: string;
  conteudo: Conteudo;
}

async function prepararLembrete(
  admin: SupabaseClient,
  remetenteId: string,
  ref: Record<string, unknown>
): Promise<{ ok: true; lembrete: Lembrete } | { ok: false; erro: string }> {
  const mensalidadeId = uuid(ref.mensalidade_id);
  const planoId = uuid(ref.plano_id);
  let alunoId: string | null = null;
  let valor = 0;
  let referenciaId: string | null = null;

  if (mensalidadeId) {
    const { data } = await admin
      .from("mensalidades")
      .select("id, personal_id, aluno_id, valor_cobrado, status")
      .eq("id", mensalidadeId)
      .maybeSingle();
    if (!data || data.personal_id !== remetenteId) return { ok: false, erro: "Mensalidade não encontrada para este personal." };
    if (data.status === "pago") return { ok: false, erro: "Esta mensalidade já está paga." };
    alunoId = data.aluno_id;
    valor = Number(data.valor_cobrado) || 0;
    referenciaId = data.id;
  } else if (planoId) {
    const { data } = await admin
      .from("planos")
      .select("id, personal_id, aluno_id, valor_mensal, status")
      .eq("id", planoId)
      .maybeSingle();
    if (!data || data.personal_id !== remetenteId) return { ok: false, erro: "Plano não encontrado para este personal." };
    if (!["ativo", "congelado"].includes(String(data.status))) return { ok: false, erro: "Este plano não está ativo." };
    alunoId = data.aluno_id;
    valor = Number(data.valor_mensal) || 0;
    referenciaId = data.id;
  } else {
    return { ok: false, erro: "Informe a mensalidade ou o plano." };
  }

  if (!alunoId || !referenciaId) return { ok: false, erro: "Aluno não encontrado." };

  const { data: vinculo } = await admin
    .from("conexoes")
    .select("id")
    .eq("personal_id", remetenteId)
    .eq("usuario_id", alunoId)
    .limit(1)
    .maybeSingle();
  if (!vinculo) return { ok: false, erro: "Sem vínculo com este aluno." };

  const desde = new Date(Date.now() - INTERVALO_LEMBRETE_MS).toISOString();
  const { data: recente } = await admin
    .from("historico_financeiro_logs")
    .select("id")
    .eq("personal_id", remetenteId)
    .eq("aluno_id", alunoId)
    .eq("tipo_evento", "lembrete_push")
    .gte("criado_em", desde)
    .limit(1)
    .maybeSingle();
  if (recente) return { ok: false, erro: "Já enviamos um lembrete para este aluno nas últimas 12 horas." };

  const personal = await buscarPersonal(admin, remetenteId);
  return {
    ok: true,
    lembrete: {
      alunoId,
      referenciaId,
      conteudo: {
        titulo: "Lembrete de pagamento 💳",
        corpo: `${primeiroNome(personal?.nome, "Seu personal")} lembrou da mensalidade de R$ ${valor.toFixed(2).replace(".", ",")}.`,
        canal: "financeiro",
        screen: "AlunoDashboard",
        params: {},
      },
    },
  };
}

async function enviarParaExpo(admin: SupabaseClient, destinatarioId: string, conteudo: Conteudo) {
  const { data: tokens } = await admin
    .from("user_push_tokens")
    .select("token")
    .eq("user_id", destinatarioId)
    .eq("ativo", true);
  const lista = (tokens ?? []).map((t: { token: string }) => t.token);
  if (lista.length === 0) return { enviados: 0, desativados: 0 };

  const mensagens = lista.map((to) => ({
    to,
    title: conteudo.titulo,
    body: conteudo.corpo,
    sound: "default",
    priority: "high",
    channelId: conteudo.canal,
    data: { screen: conteudo.screen, params: conteudo.params },
  }));

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate",
    "Content-Type": "application/json",
  };
  if (EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${EXPO_ACCESS_TOKEN}`;

  const resposta = await fetch(EXPO_PUSH_URL, { method: "POST", headers, body: JSON.stringify(mensagens) });
  const corpo = await resposta.json().catch(() => null);
  const tickets: Array<{ status?: string; details?: { error?: string } }> = Array.isArray(corpo?.data) ? corpo.data : [];

  const invalidos = tickets
    .map((ticket, i) => (ticket?.status === "error" && ticket?.details?.error === "DeviceNotRegistered" ? lista[i] : null))
    .filter((t): t is string => Boolean(t));

  if (invalidos.length > 0) {
    await admin
      .from("user_push_tokens")
      .update({ ativo: false, atualizado_em: new Date().toISOString() })
      .in("token", invalidos);
  }

  return { enviados: tickets.filter((t) => t?.status === "ok").length, desativados: invalidos.length };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Método não permitido." }, 405);
  if (!SUPABASE_URL || !CHAVE_SECRETA || !CHAVE_PUBLICA) {
    return jsonResponse({ error: "Configuração do servidor incompleta." }, 500);
  }

  const admin = createClient(SUPABASE_URL, CHAVE_SECRETA, { auth: { persistSession: false } });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonResponse({ error: "Corpo inválido." }, 400);

  const tipo = texto(body.tipo) as TipoPush;
  const ref = body.ref && typeof body.ref === "object" ? (body.ref as Record<string, unknown>) : {};
  const segredo = req.headers.get("x-push-segredo");

  try {
    if (segredo) {
      const { data: valido } = await admin.rpc("push_validar_segredo", { p_segredo: segredo });
      if (valido !== true) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
      const destinatarioId = uuid(body.destinatario_id);
      if (!TIPOS_INTERNOS.has(tipo) || !destinatarioId) return jsonResponse({ error: "Pedido inválido." }, 400);
      const conteudo = await montarConteudo(admin, { tipo, destinatarioId, ref });
      if (!conteudo) return jsonResponse({ ok: true, enviados: 0, ignorado: true });
      const resultado = await enviarParaExpo(admin, destinatarioId, conteudo);
      return jsonResponse({ ok: true, ...resultado });
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
    const usuarioClient = createClient(SUPABASE_URL, CHAVE_PUBLICA, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: { user } } = await usuarioClient.auth.getUser(authHeader.slice(7));
    if (!user) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
    if (tipo !== "lembrete_recebimento") return jsonResponse({ error: "Tipo não permitido." }, 403);

    const preparo = await prepararLembrete(admin, user.id, ref);
    if (!preparo.ok) return jsonResponse({ ok: false, error: preparo.erro }, 200);

    const { lembrete } = preparo;
    const resultado = await enviarParaExpo(admin, lembrete.alunoId, lembrete.conteudo);
    if (resultado.enviados > 0) {
      await admin.from("historico_financeiro_logs").insert({
        personal_id: user.id,
        aluno_id: lembrete.alunoId,
        referencia_id: lembrete.referenciaId,
        tipo_evento: "lembrete_push",
        descricao: "Lembrete de pagamento enviado por notificação.",
      });
    }
    return jsonResponse({ ok: true, ...resultado });
  } catch (error) {
    console.error("enviar-push", error instanceof Error ? error.message : error);
    return jsonResponse({ error: "Falha ao enviar notificação." }, 500);
  }
});
