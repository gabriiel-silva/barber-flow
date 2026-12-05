import { demoApi } from "@/src/lib/demo-store";

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true" && url.startsWith("/api/") && !url.startsWith("/api/auth/")) {
    return demoApi<T>(url, init);
  }
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error ?? `Erro ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export function todayLocal() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function formatDateTime(value: string) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T"));
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));
}

export function statusLabel(status: string) {
  return status === "CONCLUIDO" ? "Concluído" : status === "CANCELADO" ? "Cancelado" : "Agendado";
}
