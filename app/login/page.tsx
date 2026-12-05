"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Scissors, LockKeyhole, Mail, ArrowRight } from "lucide-react";
import { api } from "@/src/lib/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@barbearia.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      router.replace("/dashboard"); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }

  return <main className="login-screen">
    <section className="login-brand-panel">
      <div className="login-brand"><div className="brand-mark brand-mark-large"><Scissors size={26} /></div><div><strong>BARBER<span>FLOW</span></strong><small>GESTÃO INTELIGENTE</small></div></div>
      <div className="login-hero-copy"><div className="eyebrow light-eyebrow">GESTÃO PARA BARBEARIAS</div><h1>Seu negócio.<br/><em>Em perfeita</em><br/>harmonia.</h1><p>Clientes, profissionais e horários organizados em uma única plataforma.</p></div>
      <div className="login-decor"><span>BF</span></div>
      <div className="login-panel-foot">SIMPLES • ORGANIZADO • EFICIENTE</div>
    </section>
    <section className="login-form-panel">
      <div className="login-form-wrap"><div className="eyebrow">ÁREA ADMINISTRATIVA</div><h2>Bem-vindo de volta</h2><p className="muted">Entre com suas credenciais para acessar o painel.</p>
        <form onSubmit={submit} className="form-stack login-form">
          <label className="field-label" htmlFor="login-email">E-mail</label><div className="input-with-icon"><Mail size={17}/><input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com"/></div>
          <label className="field-label" htmlFor="login-password">Senha</label><div className="input-with-icon"><LockKeyhole size={17}/><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha"/></div>
          {error && <div role="alert" className="alert alert-error">{error}</div>}
          <button className="button button-primary button-full" disabled={busy}>{busy ? "Entrando..." : <>Acessar painel <ArrowRight size={17}/></>}</button>
        </form>
        <div className="login-hint">{process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? "Modo demonstração: use as credenciais informadas pelo administrador. Os dados de teste ficam salvos neste navegador." : "A conta inicial é criada durante a configuração do banco MySQL. Consulte o arquivo README para configurá-la."}</div>
      </div>
      <div className="login-copyright">© {new Date().getFullYear()} BarberFlow. Sistema de Gestão de Barbearia.</div>
    </section>
  </main>;
}
