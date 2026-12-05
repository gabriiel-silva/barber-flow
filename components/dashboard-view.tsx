"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Users, Scissors, UserRound, ArrowUpRight, Plus, Clock3, CalendarCheck2 } from "lucide-react";
import { api, formatDateTime } from "@/src/lib/client";

type DashboardData = {
  metrics: { clientes: number; servicos: number; profissionais: number; agendamentosHoje: number };
  proximos: Array<{ id_agendamento: number; data_hora: string; cliente: string; servico: string; profissional: string; situacao: string }>;
};

export function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<DashboardData>("/api/dashboard").then(setData).catch((e) => setError(e.message)); }, []);

  const metrics = data?.metrics;
  const cards = [
    { label: "Clientes cadastrados", value: metrics?.clientes ?? "—", icon: Users, tone: "blue", href: "/clientes", help: "Ver clientes" },
    { label: "Agendamentos hoje", value: metrics?.agendamentosHoje ?? "—", icon: CalendarCheck2, tone: "gold", href: "/agenda", help: "Abrir agenda" },
    { label: "Serviços ativos", value: metrics?.servicos ?? "—", icon: Scissors, tone: "green", href: "/servicos", help: "Ver serviços" },
    { label: "Profissionais ativos", value: metrics?.profissionais ?? "—", icon: UserRound, tone: "purple", href: "/profissionais", help: "Ver equipe" }
  ];

  return <>
    <div className="page-heading dashboard-heading"><div><div className="eyebrow">SEU NEGÓCIO EM FOCO</div><h1>Visão geral</h1><p>Acompanhe a operação da sua barbearia em um só lugar.</p></div><Link href="/agenda?novo=1" className="button button-primary"><Plus size={17}/> Novo agendamento</Link></div>
    {error && <div role="alert" className="alert alert-error">{error}</div>}
    <div className="metric-grid">{cards.map((card) => { const Icon = card.icon; return <Link href={card.href} className="metric-card" key={card.label}><div className={`metric-icon metric-${card.tone}`}><Icon size={20}/></div><div className="metric-label">{card.label}</div><div className="metric-value">{card.value}</div><div className="metric-help">{card.help}<ArrowUpRight size={14}/></div></Link>; })}</div>
    <div className="dashboard-grid">
      <section className="panel upcoming-panel"><div className="panel-heading"><div><div className="eyebrow">ACOMPANHAMENTO</div><h2>Próximos atendimentos</h2></div><Link href="/agenda" className="text-link">Ver agenda <ArrowUpRight size={14}/></Link></div>
        {!data ? <div className="empty-state">Carregando agenda...</div> : data.proximos.length === 0 ? <div className="empty-state"><CalendarDays size={26}/><strong>Nenhum atendimento próximo</strong><span>Quando houver agendamentos futuros, eles aparecerão aqui.</span></div> : <div className="upcoming-list">{data.proximos.map((item) => <div className="upcoming-row" key={item.id_agendamento}><div className="time-pill"><Clock3 size={14}/>{formatDateTime(item.data_hora)}</div><div className="upcoming-main"><strong>{item.cliente}</strong><span>{item.servico} · {item.profissional}</span></div><span className="status status-scheduled">Agendado</span></div>)}</div>}
      </section>
      <section className="panel quick-panel"><div className="eyebrow">ATALHOS</div><h2>Ações rápidas</h2><p className="muted">Acesse as tarefas mais utilizadas.</p><div className="quick-actions"><Link href="/clientes" className="quick-action"><span className="quick-action-icon"><Users size={17}/></span><span><strong>Cadastrar cliente</strong><small>Adicionar um novo contato</small></span><ArrowUpRight size={16}/></Link><Link href="/agenda?novo=1" className="quick-action"><span className="quick-action-icon"><CalendarDays size={17}/></span><span><strong>Marcar horário</strong><small>Registrar um atendimento</small></span><ArrowUpRight size={16}/></Link><Link href="/servicos" className="quick-action"><span className="quick-action-icon"><Scissors size={17}/></span><span><strong>Gerenciar serviços</strong><small>Preços e duração</small></span><ArrowUpRight size={16}/></Link></div></section>
    </div>
    <div className="dashboard-note"><div className="note-mark">✦</div><div><strong>Uma rotina mais organizada começa aqui.</strong><span>Cadastros centralizados e horários sob controle para facilitar o dia a dia da equipe.</span></div></div>
  </>;
}
