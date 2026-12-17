import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { obterEnvSupabasePublica } from "../env";

export async function criarClienteSupabaseServer() {
  const { url, anonKey } = obterEnvSupabasePublica();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookies) => {
        try {
          for (const { name, value, options } of cookies) {
            cookieStore.set(name, value, options);
          }
        } catch {
          return;
        }
      },
    },
  });
}