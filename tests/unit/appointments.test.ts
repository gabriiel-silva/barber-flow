import { describe, expect, it } from "vitest";
import { hasTimeOverlap, isAppointmentStatus, isValidLocalDateTime } from "../../src/lib/domain/appointments";

describe("regra de disponibilidade de horários", () => {
  it("detecta horários que se sobrepõem parcialmente", () => {
    expect(hasTimeOverlap(new Date("2026-12-10T10:00:00"), 40, new Date("2026-12-10T10:30:00"), 30)).toBe(true);
  });
  it("permite atendimentos consecutivos sem sobreposição", () => {
    expect(hasTimeOverlap(new Date("2026-12-10T10:00:00"), 40, new Date("2026-12-10T10:40:00"), 30)).toBe(false);
  });
  it("detecta quando um horário envolve o outro", () => {
    expect(hasTimeOverlap(new Date("2026-12-10T10:15:00"), 30, new Date("2026-12-10T10:00:00"), 60)).toBe(true);
  });
});

describe("validação de data e situação do agendamento", () => {
  it("aceita data e hora locais válidas", () => {
    expect(isValidLocalDateTime("2026-12-10T09:30")).toBe(true);
  });
  it("rejeita data inexistente e horário fora do intervalo", () => {
    expect(isValidLocalDateTime("2026-02-30T09:30")).toBe(false);
    expect(isValidLocalDateTime("2026-12-10T25:00")).toBe(false);
  });
  it("aceita somente as três situações previstas", () => {
    expect(isAppointmentStatus("AGENDADO")).toBe(true);
    expect(isAppointmentStatus("CONCLUIDO")).toBe(true);
    expect(isAppointmentStatus("CANCELADO")).toBe(true);
    expect(isAppointmentStatus("PENDENTE")).toBe(false);
  });
});
