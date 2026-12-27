// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processEvent } from "./eventConsumer.ts";
import { DomainEvent } from "../_shared/types.ts";
import { CHAVE_SECRETA, autorizacaoDeServico } from "../_shared/chaves.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!autorizacaoDeServico(authHeader)) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      CHAVE_SECRETA,
      { auth: { persistSession: false } }
    );

    const body = await req.json();
    const event = body.record as DomainEvent;

    if (!event || !event.id) {
      return new Response("Invalid payload", { status: 400 });
    }

    await processEvent(supabaseAdmin, event);

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Erro fatal no event-consumer:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});