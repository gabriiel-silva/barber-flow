export type AppointmentStatus = "AGENDADO" | "CONCLUIDO" | "CANCELADO";

export function hasTimeOverlap(
  startA: Date,
  durationA: number,
  startB: Date,
  durationB: number
): boolean {
  const endA = startA.getTime() + durationA * 60_000;
  const endB = startB.getTime() + durationB * 60_000;
  return startA.getTime() < endB && endA > startB.getTime();
}

export function isValidLocalDateTime(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  const parsed = new Date(year, month - 1, day, hour, minute);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day && hour <= 23 && minute <= 59;
}

export function isAppointmentStatus(value: string): value is AppointmentStatus {
  return ["AGENDADO", "CONCLUIDO", "CANCELADO"].includes(value);
}
