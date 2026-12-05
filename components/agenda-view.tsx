"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Plus, CalendarDays, Clock3, UserRound, Scissors, X, Save, CalendarCheck2 } from "lucide-react";
import { api, formatCurrency, formatDateTime, todayLocal } from "@/src/lib/client";

type Client = { id_cliente: number; nome: string; telefone: string };
type Service = { id_servico: number; nome: string; duracao_minutos: number; preco: number | string; ativo: number };
type Professional = { id_profissional: number; nome: string; ativo: number };
type Appointment = { id_agendamento: number; data_hora: string; situacao: string; observacao: string | null; cliente: string; telefone: string; servico: string; duracao_minutos: number; preco: number | string; profissional: string };
type FormValues = { id_cliente: string; id_profissional: string; id_servico: string; data: string; hora: string; observacao: string };

function defaultTime() {
  const now = new Date();
  now.setMinutes(Math.ceil((now.getMinutes() + 1) / 30) * 30, 0, 0);
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function AgendaView({ openInitially = false }: { openInitially?: boolean }) {
  const [date, setDate] = useState(todayLocal());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [open, setOpen] = useState(openInitially);
  const [catalogsLoading, setCatalogsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<FormValues>({ id_cliente: "", id_profissional: "", id_servico: "", data: todayLocal(), hora: defaultTime(), observacao: "" });
  const [filter, setFilter] = useState("TODOS");

  const loadAppointments = useCallback(async (selectedDate = date) => {
    try { setAppointments(await api<Appointment[]>(`/api/agendamentos?date=${selectedDate}`)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar agenda."); }
  }, [date]);
  const loadCatalogs = useCallback(async () => {
    try {
      const [c, s, p] = await Promise.all([
        api<Client[]>("/api/clientes"), api<Service[]>("/api/servicos"), api<Professional[]>("/api/profissionais")
      ]);
      setClients(c); setServices(s); setProfessionals(p);
      setForm((current) => ({ ...current, id_cliente: current.id_cliente || (c[0] ? String(c[0].id_cliente) : ""), id_servico: current.id_servico || (s.find((x) => x.ativo) ? String(s.find((x) => x.ativo)!.id_servico) : ""), id_profissional: current.id_profissional || (p.find((x) => x.ativo) ? String(p.find((x) => x.ativo)!.id_profissional) : "") }));
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar opções de cadastro."); }
    finally { setCatalogsLoading(false); }
  }, []);
  useEffect(() => { void loadAppointments(); }, [loadAppointments]);
  useEffect(() => { void loadCatalogs(); }, [loadCatalogs]);

  const activeServices = useMemo(() => services.filter((s) => Boolean(s.ativo)), [services]);
  const activeProfessionals = useMemo(() => professionals.filter((p) => Boolean(p.ativo)), [professionals]);
  const filtered = useMemo(() => appointments.filter((item) => filter === "TODOS" || item.situacao === filter), [appointments, filter]);
  const selectedService = activeServices.find((item) => String(item.id_servico) === form.id_servico);

  function openNew() {
    setError(""); setMessage(""); setForm({ id_cliente: clients[0] ? String(clients[0].id_cliente) : "", id_profissional: activeProfessionals[0] ? String(activeProfessionals[0].id_profissional) : "", id_servico: activeServices[0] ? String(activeServices[0].id_servico) : "", data: date, hora: defaultTime(), observacao: "" }); setOpen(true);
  }
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await api("/api/agendamentos", { method: "POST", body: JSON.stringify({ id_cliente: Number(form.id_cliente), id_profissional: Number(form.id_profissional), id_servico: Number(form.id_servico), data_hora: `${form.data}T${form.hora}`, observacao: form.observacao }) });
      setDate(form.data); setOpen(false); setMessage("Agendamento registrado com sucesso."); await loadAppointments(form.data);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível registrar o agendamento."); }
    finally { setBusy(false); }
  }
  async function updateStatus(id: number, status: string) {
    try { await api(`/api/agendamentos/${id}`, { method: "PATCH", body: JSON.stringify({ situacao: status }) }); setMessage("Situação atualizada."); await loadAppointments(); }
    catch (e) { setError(e instanceof Error ? e.message : "Falha ao atualizar situação."); }
  }

  const totals = { todos: appointments.length, agendados: appointments.filter((a) => a.situacao === "AGENDADO").length, concluidos: appointments.filter((a) => a.situacao === "CONCLUIDO").length, cancelados: appointments.filter((a) => a.situacao === "CANCELADO").length };

  return <>
    <div className="page-heading"><div><div className="eyebrow">PROGRAMAÇÃO DE ATENDIMENTOS</div><h1>Agenda</h1><p>Visualize os horários e mantenha a rotina da equipe organizada.</p></div><button className="button button-primary" onClick={openNew}><Plus size={17}/> Novo agendamento</button></div>
    {message && <div className="alert alert-success" role="status">{message}</div>}{error && !open && <div className="alert alert-error" role="alert">{error}</div>}
    <section className="panel agenda-panel"><div className="agenda-toolbar"><div className="date-picker-wrap"><CalendarDays size={18}/><label htmlFor="agenda-date">Data da agenda</label><input id="agenda-date" type="date" value={date} onChange={(e) => setDate(e.target.value)}/></div><div className="agenda-total"><strong>{totals.todos}</strong><span>{totals.todos === 1 ? "atendimento" : "atendimentos"} no dia</span></div></div>
      <div className="agenda-summary"><button className={`agenda-filter ${filter === "TODOS" ? "selected" : ""}`} onClick={() => setFilter("TODOS")}><span className="filter-dot filter-all"/>Todos <b>{totals.todos}</b></button><button className={`agenda-filter ${filter === "AGENDADO" ? "selected" : ""}`} onClick={() => setFilter("AGENDADO")}><span className="filter-dot filter-scheduled"/>Agendados <b>{totals.agendados}</b></button><button className={`agenda-filter ${filter === "CONCLUIDO" ? "selected" : ""}`} onClick={() => setFilter("CONCLUIDO")}><span className="filter-dot filter-done"/>Concluídos <b>{totals.concluidos}</b></button><button className={`agenda-filter ${filter === "CANCELADO" ? "selected" : ""}`} onClick={() => setFilter("CANCELADO")}><span className="filter-dot filter-cancelled"/>Cancelados <b>{totals.cancelados}</b></button></div>
      {filtered.length === 0 ? <div className="empty-state"><CalendarCheck2 size={28}/><strong>Nenhum atendimento para esta seleção</strong><span>Escolha outra data ou registre um novo agendamento.</span><button className="button button-outline button-small" onClick={openNew}><Plus size={15}/> Novo agendamento</button></div> : <div className="table-wrap"><table className="data-table agenda-table"><thead><tr><th>HORÁRIO</th><th>CLIENTE</th><th>SERVIÇO</th><th>PROFISSIONAL</th><th>SITUAÇÃO</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id_agendamento}><td><span className="appointment-time"><Clock3 size={14}/>{item.data_hora.slice(11, 16)}</span></td><td><div className="table-person"><div className="table-avatar">{item.cliente.slice(0,1).toUpperCase()}</div><div><strong>{item.cliente}</strong><small>{item.telefone}</small></div></div></td><td><div className="cell-stack"><strong>{item.servico}</strong><small>{item.duracao_minutos} min · {formatCurrency(item.preco)}</small></div></td><td><span className="table-detail"><UserRound size={14}/>{item.profissional}</span></td><td><select aria-label={`Situação do agendamento de ${item.cliente}`} className={`status-select status-select-${item.situacao.toLowerCase()}`} value={item.situacao} onChange={(e) => updateStatus(item.id_agendamento, e.target.value)}><option value="AGENDADO">Agendado</option><option value="CONCLUIDO">Concluído</option><option value="CANCELADO">Cancelado</option></select></td></tr>)}</tbody></table></div>}
    </section>
    <div className="inline-help"><Clock3 size={16}/> A aplicação considera a duração de cada serviço ao verificar conflitos de horário do mesmo profissional. Horários cancelados deixam de bloquear a agenda.</div>
    {open && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}><section className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="appointment-modal-title"><div className="modal-heading"><div><div className="eyebrow">RESERVA DE HORÁRIO</div><h2 id="appointment-modal-title">Novo agendamento</h2></div><button className="icon-button" aria-label="Fechar" onClick={() => setOpen(false)}><X size={19}/></button></div>
      {catalogsLoading ? <div className="empty-prerequisite"><strong>Carregando cadastros...</strong><p>Buscando clientes, serviços e profissionais disponíveis.</p></div> : (!clients.length || !activeServices.length || !activeProfessionals.length) ? <div className="empty-prerequisite"><strong>Cadastros necessários</strong><p>Para registrar um agendamento, é necessário ter pelo menos um cliente, um serviço ativo e um profissional ativo.</p><p>Cadastre esses itens nas seções correspondentes e volte para a agenda.</p><button className="button button-outline" onClick={() => setOpen(false)}>Fechar</button></div> : <form onSubmit={save} className="form-stack"><div className="form-row"><div className="form-field"><label htmlFor="appointment-client">Cliente *</label><select id="appointment-client" required value={form.id_cliente} onChange={(e) => setForm({ ...form, id_cliente: e.target.value })}>{clients.map((c) => <option key={c.id_cliente} value={c.id_cliente}>{c.nome}</option>)}</select></div><div className="form-field"><label htmlFor="appointment-professional">Profissional *</label><select id="appointment-professional" required value={form.id_profissional} onChange={(e) => setForm({ ...form, id_profissional: e.target.value })}>{activeProfessionals.map((p) => <option key={p.id_profissional} value={p.id_profissional}>{p.nome}</option>)}</select></div></div>
        <div className="form-field"><label htmlFor="appointment-service">Serviço *</label><select id="appointment-service" required value={form.id_servico} onChange={(e) => setForm({ ...form, id_servico: e.target.value })}>{activeServices.map((s) => <option key={s.id_servico} value={s.id_servico}>{s.nome} · {s.duracao_minutos} min · {formatCurrency(s.preco)}</option>)}</select></div>
        <div className="form-row"><div className="form-field"><label htmlFor="appointment-date">Data *</label><input id="appointment-date" type="date" required value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })}/></div><div className="form-field"><label htmlFor="appointment-time">Horário *</label><input id="appointment-time" type="time" required value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value })}/></div></div>
        {selectedService && <div className="appointment-info"><Scissors size={16}/><span>Duração prevista: <strong>{selectedService.duracao_minutos} minutos</strong></span><span className="appointment-info-price">{formatCurrency(selectedService.preco)}</span></div>}
        <div className="form-field"><label htmlFor="appointment-notes">Observação <span className="optional">(opcional)</span></label><textarea id="appointment-notes" maxLength={250} rows={2} value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} placeholder="Alguma informação para o atendimento..."/></div>
        {error && <div role="alert" className="alert alert-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setOpen(false)}>Cancelar</button><button className="button button-primary" disabled={busy}><Save size={16}/>{busy ? "Salvando..." : "Confirmar agendamento"}</button></div></form>}
    </section></div>}
  </>;
}
