import { test, expect, type Page } from "@playwright/test";
import "dotenv/config";

const email = process.env.ADMIN_EMAIL ?? "";
const password = process.env.ADMIN_PASSWORD ?? "";
const suffix = `${Date.now()}`;
let clientId = 0;
let professionalId = 0;
let serviceId = 0;
let appointmentDate = "";

function dateInDays(days: number) {
  const date = new Date(); date.setDate(date.getDate() + days);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}
async function login(page: Page) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: /acessar painel/i }).click();
  await expect(page).toHaveURL(/dashboard/);
}
async function createFixtures(page: Page) {
  const client = await page.request.post("/api/clientes", { data: { nome: `Cliente Teste ${suffix}`, telefone: "31988887777", email: `cliente${suffix}@teste.local` } });
  expect(client.ok()).toBeTruthy(); clientId = Number((await client.json()).id);
  const professional = await page.request.post("/api/profissionais", { data: { nome: `Profissional Teste ${suffix}`, telefone: "31977776666", ativo: true } });
  expect(professional.ok()).toBeTruthy(); professionalId = Number((await professional.json()).id);
  const service = await page.request.post("/api/servicos", { data: { nome: `Serviço Teste ${suffix}`, descricao: "Criado pelo teste automatizado.", duracao_minutos: 40, preco: 35, ativo: true } });
  expect(service.ok()).toBeTruthy(); serviceId = Number((await service.json()).id);
  appointmentDate = dateInDays(7);
}
async function createAppointment(page: Page, time: string) {
  return page.request.post("/api/agendamentos", {
    data: { id_cliente: clientId, id_profissional: professionalId, id_servico: serviceId, data_hora: `${appointmentDate}T${time}`, observacao: "Teste automatizado" }
  });
}

test.describe.serial("testes de aceitação do BarberFlow", () => {
  test.skip(!email || !password, "Configure ADMIN_EMAIL e ADMIN_PASSWORD para executar os testes E2E.");
  test("CT01 — cadastra cliente válido e exibe na listagem", async ({ page }) => {
    await login(page);
    const name = `Cliente CT01 ${suffix}`;
    await page.goto("/clientes");
    await page.getByRole("button", { name: /novo cliente/i }).click();
    await page.locator("#client-name").fill(name);
    await page.locator("#client-phone").fill("31999990000");
    await page.getByRole("button", { name: /salvar cliente/i }).click();
    await expect(page.getByRole("status")).toContainText("Cliente cadastrado");
    await expect(page.getByText(name)).toBeVisible();
  });
  test("CT02 — rejeita cliente sem nome", async ({ page }) => {
    await login(page);
    const response = await page.request.post("/api/clientes", { data: { nome: "", telefone: "31988887777", email: "" } });
    expect(response.status()).toBe(400);
  });
  test("CT03 — registra agendamento válido e apresenta na agenda", async ({ page }) => {
    await login(page); await createFixtures(page);
    const response = await createAppointment(page, "10:00"); expect(response.status()).toBe(201);
    await page.goto("/agenda"); await page.locator("#agenda-date").fill(appointmentDate);
    await expect(page.getByText(`Cliente Teste ${suffix}`)).toBeVisible();
  });
  test("CT04 — impede sobreposição para o mesmo profissional", async ({ page }) => {
    await login(page);
    if (!clientId || !professionalId || !serviceId) await createFixtures(page);
    const first = await createAppointment(page, "13:00"); expect(first.status()).toBe(201);
    const second = await createAppointment(page, "13:20"); expect(second.status()).toBe(409);
    expect((await second.json()).error).toContain("já possui um atendimento");
  });
  test("CT05 — consulta agendamentos pela data selecionada", async ({ page }) => {
    await login(page);
    if (!clientId || !professionalId || !serviceId) await createFixtures(page);
    const seeded = await page.request.post("/api/agendamentos", { data: { id_cliente: clientId, id_profissional: professionalId, id_servico: serviceId, data_hora: `${appointmentDate}T16:00`, observacao: "CT05" } });
    expect(seeded.status()).toBe(201);
    await page.goto("/agenda"); await page.locator("#agenda-date").fill(appointmentDate);
    await expect(page.getByText(`Cliente Teste ${suffix}`)).toBeVisible();
  });

  test("CT06 — atualiza a situação do agendamento", async ({ page }) => {
    await login(page);
    if (!clientId || !professionalId || !serviceId) await createFixtures(page);
    const created = await createAppointment(page, "18:00");
    expect(created.status()).toBe(201);
    const id = Number((await created.json()).id);
    const updated = await page.request.patch(`/api/agendamentos/${id}`, { data: { situacao: "CONCLUIDO" } });
    expect(updated.status()).toBe(200);
    const records = await page.request.get(`/api/agendamentos?date=${appointmentDate}`).then((r) => r.json());
    expect(records.find((item: { id_agendamento: number }) => item.id_agendamento === id)?.situacao).toBe("CONCLUIDO");
  });

  test("CT07 — bloqueia API sem autenticação", async ({ request }) => {
    const response = await request.get("/api/clientes");
    expect(response.status()).toBe(401);
  });

  test("CT08 — impede excluir cliente vinculado a agendamento", async ({ page }) => {
    await login(page);
    if (!clientId || !professionalId || !serviceId) await createFixtures(page);
    const response = await page.request.delete(`/api/clientes/${clientId}`);
    expect(response.status()).toBe(409);
  });
});
