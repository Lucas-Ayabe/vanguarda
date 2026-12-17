import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { createClient } from "@supabase/supabase-js";

export function carregarEnv(): void {
  process.loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
}

export function executarSeed(): void {
  carregarEnv();
  execFileSync("npm run db:seed", {
    stdio: "pipe",
    shell: true,
    env: process.env,
  });
}

export function clienteAdmin() {
  carregarEnv();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export function clientePublico() {
  carregarEnv();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
