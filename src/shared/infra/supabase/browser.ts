import { createBrowserClient } from "@supabase/ssr";

import { obterEnvSupabasePublica } from "../env";

export function criarClienteSupabaseBrowser() {
  const { url, anonKey } = obterEnvSupabasePublica();

  return createBrowserClient(url, anonKey);
}