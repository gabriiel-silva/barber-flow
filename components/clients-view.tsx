"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, Users, X, Save, Phone, Mail } from "lucide-react";
import { api } from "@/src/lib/client";

type Client = { id_cliente: number; nome: string; telefone: string; email: string | null };
type FormValues = { nome: string; telefone: string; email: string };
const emptyForm: FormValues = { nome: "", telefone: "", email: "" };

export function ClientsView() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [editing, setEditing] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => { setError(""); try { setClients(await api<Client[]>(`/api/clientes?q=${encodeURIComponent(query)}`)); } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar clientes."); } }, [query]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 180); return () => clearTimeout(timer); }, [load]);

  function openNew() { setEditing(null); setForm(emptyForm); setError(""); setModalOpen(true); }
  function openEdit(client: Client) { setEditing(client.id_cliente); setForm({ nome: client.nome, telefone: client.telefone, email: client.email ?? "" }); setError(""); setModalOpen(true); }
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await api(editing ? `/api/clientes/${editing}` : "/api/clientes", { method: editing ? "PUT" : "POST", body: JSON.stringify(form) });
      setModalOpen(false); setForm(emptyForm); setEditing(null); setMessage(editing ? "Cadastro atualizado." : "Cliente cadastrado com sucesso."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  }
  async function remove(client: Client) {
    if (!window.confirm(`Excluir o cadastro de ${client.nome}?`)) return;
    setError(""); setMessage("");
    try { await api(`/api/clientes/${client.id_cliente}`, { method: "DELETE" }); setMessage("Cliente excluído."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível excluir."); }
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">RELACIONAMENTO</div><h1>Clientes</h1><p>Organize os contatos e mantenha os cadastros sempre atualizados.</p></div><button className="button button-primary" onClick={openNew}><Plus size={17}/> Novo cliente</button></div>
    {message && <div className="alert alert-success" role="status">{message}</div>}{error && !modalOpen && <div className="alert alert-error" role="alert">{error}</div>}
    <section className="panel data-panel"><div className="data-toolbar"><div className="panel-title-group"><div className="eyebrow">BASE DE CONTATOS</div><h2>Clientes cadastrados <span className="count-badge">{clients.length}</span></h2></div><div className="search-box"><Search size={17}/><input aria-label="Buscar clientes" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome ou telefone..."/></div></div>
      {clients.length === 0 ? <div className="empty-state"><Users size={28}/><strong>Nenhum cliente encontrado</strong><span>Cadastre o primeiro cliente para começar a organizar sua base.</span><button className="button button-outline button-small" onClick={openNew}><Plus size={15}/> Cadastrar cliente</button></div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>CLIENTE</th><th>TELEFONE</th><th>E-MAIL</th><th className="actions-cell">AÇÕES</th></tr></thead><tbody>{clients.map((client) => <tr key={client.id_cliente}><td><div className="table-person"><div className="table-avatar">{client.nome.slice(0,1).toUpperCase()}</div><strong>{client.nome}</strong></div></td><td><span className="table-detail"><Phone size={14}/>{client.telefone}</span></td><td><span className="table-detail"><Mail size={14}/>{client.email || "Não informado"}</span></td><td><div className="row-actions"><button className="icon-button action-edit" title="Editar" aria-label={`Editar ${client.nome}`} onClick={() => openEdit(client)}><Pencil size={16}/></button><button className="icon-button action-delete" title="Excluir" aria-label={`Excluir ${client.nome}`} onClick={() => remove(client)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div>}
    </section>
    {modalOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="client-modal-title"><div className="modal-heading"><div><div className="eyebrow">DADOS DO CLIENTE</div><h2 id="client-modal-title">{editing ? "Editar cliente" : "Novo cliente"}</h2></div><button className="icon-button" aria-label="Fechar" onClick={() => setModalOpen(false)}><X size={19}/></button></div>
      <form onSubmit={save} className="form-stack"><div className="form-field"><label htmlFor="client-name">Nome completo *</label><input id="client-name" autoFocus required minLength={2} maxLength={100} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex.: João da Silva"/></div><div className="form-field"><label htmlFor="client-phone">Telefone *</label><input id="client-phone" required minLength={8} maxLength={20} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="(31) 99999-9999"/></div><div className="form-field"><label htmlFor="client-email">E-mail <span className="optional">(opcional)</span></label><input id="client-email" type="email" maxLength={120} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="cliente@email.com"/></div>
        {error && <div role="alert" className="alert alert-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setModalOpen(false)}>Cancelar</button><button className="button button-primary" disabled={busy}><Save size={16}/>{busy ? "Salvando..." : "Salvar cliente"}</button></div>
      </form></section></div>}
  </>;
}
