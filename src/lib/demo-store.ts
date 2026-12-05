/* Dados fictícios locais para demonstração visual. Não substituem persistência MySQL. */
type DemoState = { clients: any[]; professionals: any[]; services: any[]; appointments: any[]; next: number };
const KEY = "barberflow-demo-v1";
function localDate(offset = 0) { const d = new Date(); d.setDate(d.getDate() + offset); const p = (n:number) => String(n).padStart(2,"0"); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; }
function initial(): DemoState {
 const clients = [
  {id_cliente:1,nome:"Lucas Martins",telefone:"(31) 99912-3456",email:"lucas@email.com"},
  {id_cliente:2,nome:"Rafael Oliveira",telefone:"(31) 98876-5432",email:"rafael@email.com"},
  {id_cliente:3,nome:"Pedro Henrique",telefone:"(31) 97765-4321",email:"pedro@email.com"},
  {id_cliente:4,nome:"Bruno Costa",telefone:"(31) 96654-3210",email:"bruno@email.com"}
 ];
 const professionals = [{id_profissional:1,nome:"André Souza",telefone:"(31) 99999-1001",ativo:1},{id_profissional:2,nome:"Marcos Lima",telefone:"(31) 99999-1002",ativo:1}];
 const services = [{id_servico:1,nome:"Corte masculino",descricao:"Corte tradicional ou degradê",duracao_minutos:40,preco:45,ativo:1},{id_servico:2,nome:"Barba",descricao:"Modelagem e acabamento",duracao_minutos:30,preco:30,ativo:1},{id_servico:3,nome:"Corte + barba",descricao:"Experiência completa",duracao_minutos:60,preco:70,ativo:1}];
 const appointments = [
  {id_agendamento:1,data_hora:`${localDate()}T09:00:00`,situacao:"AGENDADO",observacao:"Degradê baixo",id_cliente:1,id_profissional:1,id_servico:1},
  {id_agendamento:2,data_hora:`${localDate()}T10:00:00`,situacao:"AGENDADO",observacao:"",id_cliente:2,id_profissional:2,id_servico:2},
  {id_agendamento:3,data_hora:`${localDate()}T11:00:00`,situacao:"CONCLUIDO",observacao:"",id_cliente:3,id_profissional:1,id_servico:3},
  {id_agendamento:4,data_hora:`${localDate(1)}T14:00:00`,situacao:"AGENDADO",observacao:"",id_cliente:4,id_profissional:2,id_servico:1}
 ];
 return {clients,professionals,services,appointments,next:5};
}
function state(): DemoState { const raw=localStorage.getItem(KEY); if(raw){try{return JSON.parse(raw) as DemoState}catch{}} const value=initial(); localStorage.setItem(KEY,JSON.stringify(value)); return value; }
function save(s:DemoState){localStorage.setItem(KEY,JSON.stringify(s));}
function response<T>(value:T):T{return value;}
export function demoApi<T>(url:string, init?:RequestInit):T {
 const method=(init?.method??"GET").toUpperCase(); const body=init?.body?JSON.parse(String(init.body)):{}; const u=new URL(url,window.location.origin); const path=u.pathname; const s=state(); let result:any;
 if(path==="/api/dashboard"&&method==="GET"){
  const today=localDate(); const todayItems=s.appointments.filter(a=>a.data_hora.slice(0,10)===today&&a.situacao==="AGENDADO");
  const proximos=s.appointments.filter(a=>a.situacao==="AGENDADO"&&a.data_hora>=`${today}T00:00:00`).sort((a,b)=>a.data_hora.localeCompare(b.data_hora)).slice(0,6).map(a=>({...a,cliente:s.clients.find(c=>c.id_cliente===a.id_cliente)?.nome??"—",servico:s.services.find(x=>x.id_servico===a.id_servico)?.nome??"—",profissional:s.professionals.find(p=>p.id_profissional===a.id_profissional)?.nome??"—"}));
  result={metrics:{clientes:s.clients.length,servicos:s.services.filter(x=>x.ativo).length,profissionais:s.professionals.filter(x=>x.ativo).length,agendamentosHoje:todayItems.length},proximos};
 } else if(path==="/api/clientes"&&method==="GET") { const q=(u.searchParams.get("q")??"").toLowerCase(); result=s.clients.filter(c=>`${c.nome} ${c.telefone} ${c.email??""}`.toLowerCase().includes(q)); }
 else if(path==="/api/clientes"&&method==="POST"){const id=s.next++;s.clients.push({id_cliente:id,...body});save(s);result={id,message:"Cliente cadastrado com sucesso."};}
 else if(path.startsWith("/api/clientes/")){const id=Number(path.split("/").pop());const i=s.clients.findIndex(x=>x.id_cliente===id);if(i<0)throw Error("Cliente não encontrado.");if(method==="PUT")s.clients[i]={...s.clients[i],...body};else if(method==="DELETE"){if(s.appointments.some(a=>a.id_cliente===id))throw Error("Não é possível excluir: existem agendamentos vinculados.");s.clients.splice(i,1);}save(s);result={message:method==="PUT"?"Cliente atualizado com sucesso.":"Cliente excluído."};}
 else if(path==="/api/profissionais"&&method==="GET")result=s.professionals;
 else if(path==="/api/profissionais"&&method==="POST"){const id=s.next++;s.professionals.push({id_profissional:id,...body,ativo:body.ativo?1:0});save(s);result={id,message:"Profissional cadastrado."};}
 else if(path.startsWith("/api/profissionais/")){const id=Number(path.split("/").pop());const i=s.professionals.findIndex(x=>x.id_profissional===id);if(i<0)throw Error("Profissional não encontrado.");s.professionals[i]={...s.professionals[i],...body,ativo:body.ativo?1:0};save(s);result={message:"Profissional atualizado."};}
 else if(path==="/api/servicos"&&method==="GET")result=s.services;
 else if(path==="/api/servicos"&&method==="POST"){const id=s.next++;s.services.push({id_servico:id,...body,ativo:body.ativo?1:0});save(s);result={id,message:"Serviço cadastrado."};}
 else if(path.startsWith("/api/servicos/")){const id=Number(path.split("/").pop());const i=s.services.findIndex(x=>x.id_servico===id);if(i<0)throw Error("Serviço não encontrado.");s.services[i]={...s.services[i],...body,ativo:body.ativo?1:0};save(s);result={message:"Serviço atualizado."};}
 else if(path==="/api/agendamentos"&&method==="GET"){const date=u.searchParams.get("date")??localDate();result=s.appointments.filter(a=>a.data_hora.slice(0,10)===date).map(a=>({...a,cliente:s.clients.find(c=>c.id_cliente===a.id_cliente)?.nome??"—",telefone:s.clients.find(c=>c.id_cliente===a.id_cliente)?.telefone??"",servico:s.services.find(x=>x.id_servico===a.id_servico)?.nome??"—",duracao_minutos:s.services.find(x=>x.id_servico===a.id_servico)?.duracao_minutos??0,preco:s.services.find(x=>x.id_servico===a.id_servico)?.preco??0,profissional:s.professionals.find(p=>p.id_profissional===a.id_profissional)?.nome??"—"}));}
 else if(path==="/api/agendamentos"&&method==="POST"){const service=s.services.find(x=>x.id_servico===Number(body.id_servico));if(!s.clients.some(x=>x.id_cliente===Number(body.id_cliente))||!s.professionals.some(x=>x.id_profissional===Number(body.id_profissional)&&x.ativo)||!service||!service.ativo)throw Error("Selecione cliente, serviço e profissional válidos.");const start=new Date(body.data_hora).getTime(),end=start+service.duracao_minutos*60000;const conflict=s.appointments.some(a=>a.id_profissional===Number(body.id_profissional)&&a.situacao!=="CANCELADO"&&start<new Date(a.data_hora).getTime()+(s.services.find(x=>x.id_servico===a.id_servico)?.duracao_minutos??0)*60000&&end>new Date(a.data_hora).getTime());if(conflict)throw Error("Este profissional já possui um atendimento nesse intervalo. Escolha outro horário.");const id=s.next++;s.appointments.push({id_agendamento:id,...body,data_hora:body.data_hora+":00",situacao:"AGENDADO"});save(s);result={id,message:"Agendamento registrado com sucesso."};}
 else if(path.startsWith("/api/agendamentos/")&&method==="PATCH"){const id=Number(path.split("/").pop());const a=s.appointments.find(x=>x.id_agendamento===id);if(!a)throw Error("Agendamento não encontrado.");a.situacao=body.situacao;save(s);result={message:"Situação do agendamento atualizada."};}
 else throw Error("Operação indisponível no modo demonstração.");
 return response(result as T);
}
