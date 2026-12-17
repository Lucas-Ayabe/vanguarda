import { redirect } from "next/navigation";

import { LoginForm } from "@/features/usuarios/ui/login-form";
import { obterSessao } from "@/features/usuarios/server";

export default async function PaginaLogin() {
  const sessao = await obterSessao();
  if (sessao) {
    redirect("/painel");
  }

  return (
    <main className="pagina-auth">
      <section className="cartao cartao-auth">
        <p className="marca">Vanguardia Proteção Veicular</p>
        <h1>Entrar</h1>
        <p className="texto">
          Acesse o painel com o e-mail e a senha da sua conta.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
