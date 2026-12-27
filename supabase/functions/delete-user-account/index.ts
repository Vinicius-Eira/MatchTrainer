import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CHAVE_SECRETA, CHAVE_PUBLICA } from "../_shared/chaves.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BUCKETS_POR_USUARIO = [
  "media",
  "vitrine-personal",
  "avatars",
  "avatars-alunos",
  "exercise-media",
  "cref-documentos",
  "contratos-documentos",
] as const;

const BUCKET_BIO = "bioimpedancia-documentos";
const BUCKETS_CONHECIDOS = new Set<string>([...BUCKETS_POR_USUARIO, BUCKET_BIO]);
const STORAGE_URL_REGEX = /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/?#]+)\/([^?#]+)/i;

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function adicionarCaminho(mapa: Map<string, Set<string>>, bucket: string, path: string) {
  const limpo = path.replace(/^\/+/, "").trim();
  if (!limpo || limpo.includes("..") || !BUCKETS_CONHECIDOS.has(bucket)) return;
  let conjunto = mapa.get(bucket);
  if (!conjunto) {
    conjunto = new Set<string>();
    mapa.set(bucket, conjunto);
  }
  conjunto.add(limpo);
}

function registrarReferencia(mapa: Map<string, Set<string>>, raw: string, userId: string, conexoesAluno: Set<string>) {
  const valor = raw.trim();
  if (!valor || valor.includes("..")) return;

  const matchUrl = valor.match(STORAGE_URL_REGEX);
  if (matchUrl) {
    const bucket = decodeURIComponent(matchUrl[1]);
    const path = decodeURIComponent(matchUrl[2]);
    adicionarCaminho(mapa, bucket, path);
    return;
  }

  if (valor.startsWith(`${userId}/`)) {
    adicionarCaminho(mapa, "cref-documentos", valor);
    adicionarCaminho(mapa, "contratos-documentos", valor);
    adicionarCaminho(mapa, "media", valor);
    adicionarCaminho(mapa, "vitrine-personal", valor);
    adicionarCaminho(mapa, "exercise-media", valor);
    return;
  }

  if (valor.startsWith(`user_${userId}/`)) {
    adicionarCaminho(mapa, BUCKET_BIO, valor);
    return;
  }

  const primeiroSegmento = valor.split("/")[0];
  if (primeiroSegmento && conexoesAluno.has(primeiroSegmento)) {
    adicionarCaminho(mapa, BUCKET_BIO, valor);
  }
}

async function listarArquivosPrefixo(
  supabaseAdmin: SupabaseClient,
  bucket: string,
  prefix: string,
  profundidade = 0
): Promise<string[]> {
  if (profundidade > 4) return [];
  const acumulados: string[] = [];
  const limite = 100;
  let offset = 0;

  while (true) {
    const { data, error } = await supabaseAdmin.storage.from(bucket).list(prefix, {
      limit: limite,
      offset,
    });

    if (error || !Array.isArray(data) || data.length === 0) {
      break;
    }

    for (const item of data) {
      if (!item?.name) continue;
      const caminhoCompleto = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        const internos = await listarArquivosPrefixo(supabaseAdmin, bucket, caminhoCompleto, profundidade + 1);
        acumulados.push(...internos);
      } else {
        acumulados.push(caminhoCompleto);
      }
    }

    if (data.length < limite) break;
    offset += limite;
  }

  return acumulados;
}

async function limparStorageUsuario(
  supabaseAdmin: SupabaseClient,
  userId: string,
  conexaoIdsAluno: string[],
  refs: string[]
): Promise<number> {
  const arquivosPorBucket = new Map<string, Set<string>>();
  const conexoesSet = new Set(conexaoIdsAluno);

  for (const ref of refs) {
    if (typeof ref === "string") {
      registrarReferencia(arquivosPorBucket, ref, userId, conexoesSet);
    }
  }

  for (const bucket of BUCKETS_POR_USUARIO) {
    try {
      const encontrados = await listarArquivosPrefixo(supabaseAdmin, bucket, userId);
      for (const path of encontrados) {
        adicionarCaminho(arquivosPorBucket, bucket, path);
      }
    } catch (err) {
      console.warn(`[delete-user-account] Aviso ao listar ${bucket}/${userId}:`, err);
    }
  }

  const prefixosBio = [`user_${userId}`, ...conexaoIdsAluno];
  for (const prefixo of prefixosBio) {
    try {
      const encontrados = await listarArquivosPrefixo(supabaseAdmin, BUCKET_BIO, prefixo);
      for (const path of encontrados) {
        adicionarCaminho(arquivosPorBucket, BUCKET_BIO, path);
      }
    } catch (err) {
      console.warn(`[delete-user-account] Aviso ao listar ${BUCKET_BIO}/${prefixo}:`, err);
    }
  }

  let totalRemovidos = 0;
  for (const [bucket, conjunto] of arquivosPorBucket.entries()) {
    const caminhos = Array.from(conjunto);
    for (let i = 0; i < caminhos.length; i += 100) {
      const lote = caminhos.slice(i, i + 100);
      try {
        const { data, error } = await supabaseAdmin.storage.from(bucket).remove(lote);
        if (error) {
          console.warn(`[delete-user-account] Aviso ao remover lote em ${bucket}:`, error.message);
        } else if (Array.isArray(data)) {
          totalRemovidos += data.length;
        }
      } catch (err) {
        console.warn(`[delete-user-account] Excecao ao remover lote em ${bucket}:`, err);
      }
    }
  }

  return totalRemovidos;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Metodo nao permitido." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = CHAVE_PUBLICA;
  const serviceKey = CHAVE_SECRETA;

  if (!supabaseUrl || !anonKey || !serviceKey) {
    console.error("[delete-user-account] Variaveis do Supabase ausentes.");
    return jsonResponse({ ok: false, error: "Configuracao do servidor incompleta." }, 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const matchBearer = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = matchBearer?.[1]?.trim() ?? "";

  if (!token) {
    return jsonResponse({ ok: false, error: "Usuario nao autenticado." }, 401);
  }

  const supabaseUser = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authError,
  } = await supabaseUser.auth.getUser(token);

  if (authError || !user) {
    return jsonResponse({ ok: false, error: "Sessao invalida ou expirada." }, 401);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: arquivosData, error: coletaError } = await supabaseAdmin.rpc(
    "coletar_arquivos_exclusao_conta",
    { p_user_id: user.id }
  );

  if (coletaError) {
    console.error("[delete-user-account] Falha ao coletar arquivos:", coletaError.message);
    return jsonResponse({ ok: false, error: "Falha ao preparar exclusao da conta." }, 500);
  }

  const conexaoIdsAluno: string[] = Array.isArray(arquivosData?.conexao_ids_aluno)
    ? arquivosData.conexao_ids_aluno.map(String)
    : [];
  const refs: string[] = Array.isArray(arquivosData?.refs) ? arquivosData.refs.map(String) : [];

  const totalRemovidos = await limparStorageUsuario(supabaseAdmin, user.id, conexaoIdsAluno, refs);

  const { error: limpezaError } = await supabaseAdmin.rpc("executar_exclusao_conta", {
    p_user_id: user.id,
  });

  if (limpezaError) {
    console.error("[delete-user-account] Falha na limpeza do banco:", limpezaError.message);
    return jsonResponse({ ok: false, error: "Falha ao limpar dados da conta." }, 500);
  }

  const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(user.id);

  if (deleteAuthError) {
    console.error("[delete-user-account] Falha ao remover usuario de auth.users:", deleteAuthError.message);
    return jsonResponse({ ok: false, error: "Falha ao remover credenciais da conta." }, 500);
  }

  return jsonResponse({
    ok: true,
    deleted: true,
    storage_files_removed: totalRemovidos,
  });
});
