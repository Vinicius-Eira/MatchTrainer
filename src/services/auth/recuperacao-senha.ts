import { supabase } from "../supabase";

export interface ParametrosAuthUrl {
  accessToken: string | null;
  refreshToken: string | null;
  code: string | null;
  type: string | null;
}

export interface ResultadoSessaoUrl {
  ok: boolean;
  isRecovery: boolean;
  isSignup: boolean;
}

let recuperacaoAtiva = false;
const promessasPorChave = new Map<string, Promise<ResultadoSessaoUrl>>();

export function isRecuperacaoAtiva(): boolean {
  return recuperacaoAtiva;
}

export function marcarRecuperacaoAtiva(ativa: boolean): void {
  recuperacaoAtiva = ativa;
}

function decodificarSeguro(valor: string): string {
  try {
    return decodeURIComponent(valor);
  } catch {
    return valor;
  }
}

export function extrairParametrosAuthUrl(url: string): ParametrosAuthUrl {
  const resultado: ParametrosAuthUrl = {
    accessToken: null,
    refreshToken: null,
    code: null,
    type: null,
  };

  const partes: string[] = [];
  const idxHash = url.indexOf("#");
  const semHash = idxHash >= 0 ? url.slice(0, idxHash) : url;
  if (idxHash >= 0) {
    partes.push(url.slice(idxHash + 1));
  }
  const idxQuery = semHash.indexOf("?");
  if (idxQuery >= 0) {
    partes.push(semHash.slice(idxQuery + 1));
  }

  for (const bloco of partes) {
    for (const par of bloco.split("&")) {
      if (!par) continue;
      const idxIgual = par.indexOf("=");
      if (idxIgual < 0) continue;
      const chave = decodificarSeguro(par.slice(0, idxIgual));
      const valor = decodificarSeguro(par.slice(idxIgual + 1));
      if (chave === "access_token") resultado.accessToken = valor;
      if (chave === "refresh_token") resultado.refreshToken = valor;
      if (chave === "code") resultado.code = valor;
      if (chave === "type") resultado.type = valor;
    }
  }

  return resultado;
}

export function isUrlDeRecuperacaoSenha(url: string | null | undefined): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (lower.includes("redefinir-senha")) return true;
  if (lower.includes("type=recovery")) return true;
  const params = extrairParametrosAuthUrl(url);
  if (params.type === "recovery") return true;
  if (params.code && params.type !== "signup") return true;
  return false;
}

export function estabelecerSessaoDeUrl(url: string): Promise<ResultadoSessaoUrl> {
  const params = extrairParametrosAuthUrl(url);
  const lower = url.toLowerCase();
  const isRecovery = params.type === "recovery" || lower.includes("redefinir-senha") || (Boolean(params.code) && params.type !== "signup");
  const isSignup = params.type === "signup";

  const chave = params.code
    ? `code:${params.code}`
    : params.accessToken
      ? `token:${params.accessToken}`
      : `url:${url}`;

  const existente = promessasPorChave.get(chave);
  if (existente) return existente;

  const tarefa = (async (): Promise<ResultadoSessaoUrl> => {
    try {
      if (params.accessToken && params.refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: params.accessToken,
          refresh_token: params.refreshToken,
        });
        return { ok: !error, isRecovery, isSignup };
      }

      if (params.code) {
        const { error } = await supabase.auth.exchangeCodeForSession(params.code);
        return { ok: !error, isRecovery, isSignup };
      }

      return { ok: false, isRecovery, isSignup };
    } catch {
      return { ok: false, isRecovery, isSignup };
    }
  })();

  promessasPorChave.set(chave, tarefa);
  return tarefa;
}
