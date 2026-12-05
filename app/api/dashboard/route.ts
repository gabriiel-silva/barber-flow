import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";

function appLocalDateTime() {
  const timeZone = process.env.APP_TIME_ZONE ?? "America/Sao_Paulo";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${value.year}-${value.month}-${value.day}`,
    dateTime: `${value.year}-${value.month}-${value.day} ${value.hour}:${value.minute}:${value.second}`
  };
}

export async function GET() {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const localNow = appLocalDateTime();
    const [[clientRows], [serviceRows], [professionalRows], [todayRows], [upcomingRows]] = await Promise.all([
      pool.query<RowDataPacket[]>("SELECT COUNT(*) AS total FROM clientes"),
      pool.query<RowDataPacket[]>("SELECT COUNT(*) AS total FROM servicos WHERE ativo = 1"),
      pool.query<RowDataPacket[]>("SELECT COUNT(*) AS total FROM profissionais WHERE ativo = 1"),
      pool.execute<RowDataPacket[]>("SELECT COUNT(*) AS total FROM agendamentos WHERE DATE(data_hora) = ? AND situacao = 'AGENDADO'", [localNow.date]),
      pool.query<RowDataPacket[]>(`SELECT a.id_agendamento, DATE_FORMAT(a.data_hora, '%Y-%m-%dT%H:%i:%s') AS data_hora,
        a.situacao, c.nome AS cliente, s.nome AS servico, p.nome AS profissional
        FROM agendamentos a JOIN clientes c ON c.id_cliente = a.id_cliente
        JOIN servicos s ON s.id_servico = a.id_servico JOIN profissionais p ON p.id_profissional = a.id_profissional
        WHERE a.data_hora >= ? AND a.situacao = 'AGENDADO' ORDER BY a.data_hora LIMIT 6`, [localNow.dateTime])
    ]);
    return NextResponse.json({
      metrics: {
        clientes: Number(clientRows[0].total),
        servicos: Number(serviceRows[0].total),
        profissionais: Number(professionalRows[0].total),
        agendamentosHoje: Number(todayRows[0].total)
      },
      proximos: upcomingRows
    });
  } catch (error) {
    return handleApiError(error);
  }
}
