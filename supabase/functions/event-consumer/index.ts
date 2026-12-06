// @ts-nocheck
/* eslint-disable */
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supab   ase/supabase-js@2";
import { processEvent } from "./eventConsumer.ts";
import { DomainEvent } from "../_shared/types.ts";

const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!SERVICE_KEY || authHeader !== `Bearer ${SERVICE_KEY}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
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