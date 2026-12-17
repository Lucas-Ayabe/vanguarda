import "server-only";

import { createClient } from "@supabase/supabase-js";

import { obterEnvSupabaseServidor } from "../env";

export function criarClienteSupabaseAdmin() {
  const { url, serviceRoleKey } = obterEnvSupabaseServidor();

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}