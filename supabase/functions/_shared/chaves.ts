const SECRETA_NOVA = Deno.env.get("SB_SECRET_KEY") || "";
const SECRETA_LEGADA = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const PUBLICA_NOVA = Deno.env.get("SB_PUBLISHABLE_KEY") || "";
const PUBLICA_LEGADA = Deno.env.get("SUPABASE_ANON_KEY") || "";

export const CHAVE_SECRETA = SECRETA_NOVA || SECRETA_LEGADA;
export const CHAVE_PUBLICA = PUBLICA_NOVA || PUBLICA_LEGADA;

export function autorizacaoDeServico(authHeader: string | null): boolean {
  if (!authHeader) return false;
  return [SECRETA_NOVA, SECRETA_LEGADA].some((chave) => chave.length > 0 && authHeader === `Bearer ${chave}`);
}
