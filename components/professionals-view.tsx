"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Plus, UserRound, Pencil, X, Save, Phone, ShieldCheck } from "lucide-react";
import { api } from "@/src/lib/client";

type Professional = { id_profissional: number; nome: string; telefone: string | null; ativo: number };
type FormValues = { nome: string; telefone: string; ativo: boolean };
const emptyForm: FormValues = { nome: "", telefone: "", ativo: true };

export function ProfessionalsView() {
  const [items, setItems] = useState<Professional[]>([]);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [editing, setEditing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => { try { setItems(await api<Professional[]>("/api/profissionais")); } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar profissionais."); } }, []);
  useEffect(() => { void load(); }, [load]);
  function edit(item?: Professional) { setEditing(item?.id_profissional ?? null); setForm(item ? { nome: item.nome, telefone: item.telefone ?? "", ativo: Boolean(item.ativo) } : emptyForm); setError(""); setOpen(true); }
  async function save(event: FormEvent) { event.preventDefault(); setBusy(true); setError(""); setMessage(""); try { await api(editing ? `/api/profissionais/${editing}` : "/api/profissionais", { method: editing ? "PUT" : "POST", body: JSON.stringify(form) }); setOpen(false); setMessage(editing ? "Profissional atualizado." : "Profissional cadastrado."); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar."); } finally { setBusy(false); } }
  return <>
    <div className="page-heading"><div><div className="eyebrow">EQUIPE</div><h1>Profissionais</h1><p>Cadastre quem realiza os atendimentos e controle a disponibilidade da equipe.</p></div><button className="button button-primary" onClick={() => edit()}><Plus size={17}/> Novo profissional</button></div>
    {message && <div className="alert alert-success" role="status">{message}</div>}{error && !open && <div className="alert alert-error" role="alert">{error}</div>}
    {items.length === 0 ? <section className="panel empty-state"><UserRound size={28}/><strong>Nenhum profissional cadastrado</strong><span>Cadastre pelo menos um profissional para registrar agendamentos.</span><button className="button button-outline button-small" onClick={() => edit()}><Plus size={15}/> Cadastrar profissional</button></section> : <div className="professional-grid">{items.map((item) => <article className={`professional-card ${!item.ativo ? "service-inactive" : ""}`} key={item.id_profissional}><div className="professional-avatar">{item.nome.slice(0,1).toUpperCase()}</div><div className="professional-info"><h2>{item.nome}</h2><span className={`status ${item.ativo ? "status-active" : "status-inactive"}`}>{item.ativo ? "Ativo" : "Inativo"}</span><p><Phone size={14}/>{item.telefone || "Telefone não informado"}</p></div><button className="icon-button action-edit" aria-label={`Editar ${item.nome}`} onClick={() => edit(item)}><Pencil size={16}/></button></article>)}</div>}
    <div className="inline-help"><ShieldCheck size={16}/> Profissionais inativos não podem receber novos agendamentos. O histórico permanece preservado.</div>
    {open && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="professional-modal-title"><div className="modal-heading"><div><div className="eyebrow">CADASTRO DA EQUIPE</div><h2 id="professional-modal-title">{editing ? "Editar profissional" : "Novo profissional"}</h2></div><button className="icon-button" aria-label="Fechar" onClick={() => setOpen(false)}><X size={19}/></button></div><form onSubmit={save} className="form-stack"><div className="form-field"><label htmlFor="professional-name">Nome *</label><input id="professional-name" required minLength={2} maxLength={100} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Nome do profissional"/></div><div className="form-field"><label htmlFor="professional-phone">Telefone</label><input id="professional-phone" maxLength={20} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="(31) 99999-9999"/></div><label className="checkbox-field"><input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })}/> Profissional disponível para agendamentos</label>{error && <div role="alert" className="alert alert-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setOpen(false)}>Cancelar</button><button className="button button-primary" disabled={busy}><Save size={16}/>{busy ? "Salvando..." : "Salvar profissional"}</button></div></form></section></div>}
  </>;
}
