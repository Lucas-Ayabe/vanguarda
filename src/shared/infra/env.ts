export interface EnvSupabasePublica {
  url: string;
  anonKey: string;
}

export interface EnvSupabaseServidor extends EnvSupabasePublica {
  serviceRoleKey: string;
}

function valorObrigatorio(nome: string): string {
  const valor = process.env[nome];

  if (!valor || valor.trim() === "") {
    throw new Error(`Variável de ambiente ${nome} não configurada.`);
  }

  return valor.trim();
}

export function obterEnvSupabasePublica(): EnvSupabasePublica {
  return {
    url: valorObrigatorio("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: valorObrigatorio("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  };
}

export function obterEnvSupabaseServidor(): EnvSupabaseServidor {
  return {
    ...obterEnvSupabasePublica(),
    serviceRoleKey: valorObrigatorio("SUPABASE_SERVICE_ROLE_KEY"),
  };
}