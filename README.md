# BarberFlow — Sistema de Gestão de Barbearia

Aplicação web acadêmica construída com Next.js, React, TypeScript e **MySQL como único banco de dados**. Preparada para execução local e publicação da aplicação na Vercel com MySQL externo.

## Funcionalidades

- Autenticação administrativa com senha armazenada em hash bcrypt e sessão em cookie HTTP-only.
- Cadastro, busca, edição e exclusão de clientes (a exclusão é bloqueada quando o cliente possui agendamentos relacionados).
- Cadastro e manutenção de serviços, incluindo duração, preço e ativação/desativação.
- Cadastro e ativação/desativação de profissionais.
- Registro de agendamentos vinculando cliente, serviço e profissional.
- Consulta da agenda por data, com filtro por situação.
- Atualização da situação: AGENDADO, CONCLUIDO ou CANCELADO.
- Prevenção de sobreposição de horários para o mesmo profissional, considerando a duração dos serviços. Agendamentos cancelados não bloqueiam a agenda.
- Painel inicial com indicadores e próximos atendimentos.

## Tecnologias

- Next.js 16 (App Router) e React 19.
- TypeScript.
- Node.js 20.9 ou superior.
- MySQL 8.0.16 ou superior (único banco de dados).
- `mysql2` para conexão e comandos SQL preparados; sem ORM.
- `bcryptjs` e `jose` para credenciais e sessão.
- `zod` para validação de entrada.
- Vitest para testes unitários e Playwright para testes de aceitação.
- CSS responsivo próprio e Lucide React para ícones.

## Modo demonstração na Vercel (sem MySQL)

Para apresentar as telas sem configurar um servidor MySQL, adicione estas variáveis em Vercel → Settings → Environment Variables, no ambiente Production:

```dotenv
DEMO_MODE=true
NEXT_PUBLIC_DEMO_MODE=true
ADMIN_NAME=Administrador
ADMIN_EMAIL=admin@barbearia.com
ADMIN_PASSWORD=teste123
AUTH_SECRET=gere-um-segredo-aleatorio-com-pelo-menos-32-caracteres
```

Nesse modo, o login é validado pelas variáveis de ambiente e os cadastros/agendamentos de demonstração são mantidos no `localStorage` do navegador. Não é necessário definir `DATABASE_URL`. Os dados são fictícios, ficam restritos ao navegador utilizado e podem ser apagados ao limpar os dados do site. O modo demonstração é apenas para apresentação visual e testes exploratórios; não substitui persistência MySQL, testes de integração ou evidências de gravação no banco. Para voltar ao modo normal, defina as duas variáveis `DEMO_MODE` e `NEXT_PUBLIC_DEMO_MODE` como `false`, configure o MySQL e execute `npm run db:setup`.

**Segurança:** não use a senha de demonstração nem um `AUTH_SECRET` publicado em produção real. Gere um segredo novo e mantenha-o somente nas variáveis privadas da Vercel.

## Requisitos para executar localmente

1. Node.js 20.9+ e npm.
2. Uma instância MySQL 8.0.16+ acessível a partir do computador.
3. Um banco vazio criado no MySQL, por exemplo `barbearia`.

### 1. Preparar as variáveis de ambiente

Copie `.env.example` para `.env.local` (para a aplicação Next.js) e para `.env` (para os scripts de configuração/testes, se preferir manter as mesmas variáveis nos dois arquivos). Preencha os valores reais. Não publique nem envie esses arquivos ao Git.

Exemplo de desenvolvimento local:

```dotenv
DATABASE_URL="mysql://root:SUA_SENHA@127.0.0.1:3306/barbearia"
AUTH_SECRET="gere-um-segredo-aleatorio-com-pelo-menos-32-caracteres"
ADMIN_NAME="Administrador"
ADMIN_EMAIL="admin@barbearia.com"
ADMIN_PASSWORD="uma-senha-forte-com-10-ou-mais-caracteres"
APP_TIME_ZONE="America/Sao_Paulo"
```

A senha do banco precisa estar codificada para URL quando contiver caracteres reservados, como `@`, `#`, `?` ou `/`. Como alternativa, configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e, quando exigido pelo provedor, `DB_SSL=true`.

### 2. Instalar e preparar o banco

```bash
npm install
npm run db:setup
```

O script cria as tabelas `usuarios`, `clientes`, `profissionais`, `servicos` e `agendamentos`, adiciona o usuário administrador e, caso ainda não existam, cria um profissional e dois serviços iniciais de exemplo. Esses registros de demonstração devem ser ajustados ou excluídos conforme a realidade da barbearia.

O banco precisa existir antes de rodar o script. O usuário MySQL precisa ter permissão para criar tabelas e inserir/atualizar registros.

### 3. Iniciar a aplicação

```bash
npm run dev
```

Abra `http://localhost:3000`. Entre com `ADMIN_EMAIL` e `ADMIN_PASSWORD` configurados no `.env.local`/`.env` e usados no passo de preparação do banco.

### 4. Verificações automatizadas

Testes unitários da regra de horários e validações:

```bash
npm test
```

Testes de aceitação da aplicação (exigem banco MySQL já preparado e variáveis de administrador configuradas):

```bash
npx playwright install chromium
npm run test:e2e
```

Os testes E2E criam registros identificados como dados de teste na base configurada. Use uma base separada para testes, nunca a base com dados reais. Os cenários CT01–CT05 cobrem os testes apresentados no relatório acadêmico; CT06–CT08 ampliam a verificação para atualização de situação, autenticação e integridade referencial.

Para compilar a aplicação:

```bash
npm run build
npm run start
```

## Publicação na Vercel

A Vercel executa a aplicação Next.js. O MySQL deve ser fornecido por um serviço externo que aceite conexões de saída da aplicação Vercel. Crie o banco e as tabelas no provedor escolhido, verificando a disponibilidade regional, TLS, limites de conexão e regras de rede.

1. Envie a pasta deste projeto para um repositório Git.
2. Importe o repositório na Vercel e mantenha o framework preset Next.js.
3. Em **Project Settings → Environment Variables**, configure:
   - `DATABASE_URL`: URL MySQL fornecida pelo serviço externo; ou o conjunto `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
   - `DB_SSL=true` se o provedor exigir TLS e não fornecer parâmetros TLS diretamente na URL.
   - `AUTH_SECRET`: segredo aleatório com pelo menos 32 caracteres.
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` e, opcionalmente, `ADMIN_NAME`.
4. Execute `npm run db:setup` em ambiente seguro com acesso ao mesmo banco de produção, ou aplique `sql/schema.sql` e crie o usuário administrador pelo script `scripts/setup-db.ts`. Não exponha uma rota pública de inicialização do banco.
5. Faça o deploy. A aplicação utiliza o runtime Node.js para as rotas que acessam MySQL; não configure essas rotas para Edge Runtime.
6. Teste login, criação de cliente, serviço, profissional e agendamento na URL publicada.

**Importante:** o banco MySQL não é criado pela Vercel. A conexão deve ser feita com credenciais privadas configuradas no servidor. Não use `NEXT_PUBLIC_` nas variáveis do banco, senha administrativa ou segredo de autenticação. Restrinja o usuário MySQL às permissões e ao banco necessários. Para implantação real, prefira TLS e limites de conexão compatíveis com o plano do provedor.

## Regras de negócio implementadas

1. Cliente exige nome e telefone; e-mail é opcional e validado quando informado.
2. Serviço exige nome, duração entre 5 e 600 minutos e preço não negativo.
3. Apenas serviços e profissionais ativos podem ser selecionados em novos agendamentos.
4. Um agendamento precisa referenciar cliente, serviço e profissional existentes.
5. Para um mesmo profissional, intervalos de atendimentos não podem se sobrepor. A verificação considera a duração do serviço atual e dos atendimentos existentes.
6. Um agendamento CANCELADO não ocupa o horário; AGENDADO e CONCLUIDO continuam ocupando-o no histórico.
7. A situação pode ser atualizada entre AGENDADO, CONCLUIDO e CANCELADO.
8. As chaves estrangeiras impedem a exclusão de clientes, profissionais ou serviços utilizados em agendamentos; profissionais e serviços podem ser desativados.

## Estrutura do projeto

```text
app/
  (app)/                  páginas protegidas do painel
  api/                    rotas HTTP para autenticação e operações
  login/                  tela de acesso
components/                interface e componentes de cada módulo
src/lib/                   conexão MySQL, sessão e regras de domínio
sql/schema.sql             estrutura de tabelas MySQL
scripts/setup-db.ts        inicialização do banco e usuário admin
tests/unit/                testes unitários
tests/e2e/                 testes de aceitação Playwright
```

## Casos de teste alinhados ao relatório

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT01 | Cadastrar cliente com nome e telefone válidos | Registro salvo no MySQL e exibido na listagem |
| CT02 | Enviar cadastro de cliente sem nome | API rejeita a entrada; nenhum registro é incluído |
| CT03 | Registrar agendamento com cliente, serviço, profissional e horário livres | Registro salvo e exibido na agenda da data |
| CT04 | Tentar agendar o mesmo profissional em intervalo sobreposto | Sistema responde conflito HTTP 409 e não grava o segundo agendamento |
| CT05 | Consultar agenda de uma data com registros | São exibidos os agendamentos da data selecionada |
| CT06 | Atualizar situação para CONCLUIDO ou CANCELADO | Situação persistida e apresentada na agenda |
| CT07 | Tentar abrir módulo sem autenticação | A aplicação redireciona ao login e APIs retornam HTTP 401 |
| CT08 | Tentar excluir cadastro associado a agendamentos | MySQL impede a exclusão pela chave estrangeira e a aplicação informa o motivo |

## Limitações e próximos incrementos

A aplicação é um protótipo funcional administrativo para o escopo acadêmico. Não inclui pagamento, caixa, estoque, comissões, notificações, agendamento público pelo cliente, múltiplas unidades ou gestão avançada de permissões. O cadastro de usuários é inicializado pelo script; a interface de gestão de contas não faz parte do escopo atual.

Os testes automatizados não substituem a execução dos testes na infraestrutura final. Para o relatório acadêmico, registre o navegador, a data, a versão, o banco utilizado e os resultados observados, e produza capturas de tela próprias depois de executar o sistema. Não declare os testes de aceitação como aprovados antes de executá-los no seu ambiente.
