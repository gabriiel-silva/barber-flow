import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { z } from "zod";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { isValidLocalDateTime } from "@/src/lib/domain/appointments";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";

const schema = z.object({
  id_cliente: z.coerce.number().int().positive(),
  id_profissional: z.coerce.number().int().positive(),
  id_servico: z.coerce.number().int().positive(),
  data_hora: z.string(),
  observacao: z.string().trim().max(250).optional().or(z.literal(""))
});

export async function GET(request: NextRequest) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const date = request.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return jsonError("Data inválida.");
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.id_agendamento, DATE_FORMAT(a.data_hora, '%Y-%m-%dT%H:%i:%s') AS data_hora,
        a.situacao, a.observacao, a.id_cliente, a.id_profissional, a.id_servico,
        c.nome AS cliente, c.telefone, s.nome AS servico, s.duracao_minutos, s.preco,
        p.nome AS profissional
       FROM agendamentos a
       INNER JOIN clientes c ON c.id_cliente = a.id_cliente
       INNER JOIN servicos s ON s.id_servico = a.id_servico
       INNER JOIN profissionais p ON p.id_profissional = a.id_profissional
       WHERE DATE(a.data_hora) = ?
       ORDER BY a.data_hora, p.nome`,
      [date]
    );
    return NextResponse.json(rows);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  const connection = await pool.getConnection();
  try {
    const input = schema.parse(await request.json());
    if (!isValidLocalDateTime(input.data_hora)) return jsonError("Informe uma data e horário válidos.");
    const sqlDateTime = `${input.data_hora.replace("T", " ")}:00`;

    await connection.beginTransaction();

    // O bloqueio da linha do profissional serializa duas tentativas simultâneas de agendamento.
    const [professionalRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id_profissional FROM profissionais WHERE id_profissional = ? AND ativo = 1 FOR UPDATE",
      [input.id_profissional]
    );
    if (!professionalRows.length) {
      await connection.rollback();
      return jsonError("O profissional selecionado não existe ou está inativo.", 422);
    }

    const [clientRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id_cliente FROM clientes WHERE id_cliente = ? LIMIT 1", [input.id_cliente]
    );
    const [serviceRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id_servico, duracao_minutos FROM servicos WHERE id_servico = ? AND ativo = 1 LIMIT 1", [input.id_servico]
    );
    if (!clientRows.length || !serviceRows.length) {
      await connection.rollback();
      return jsonError("Selecione um cliente e um serviço válidos e ativos.", 422);
    }

    const duration = Number(serviceRows[0].duracao_minutos);
    const [conflicts] = await connection.execute<RowDataPacket[]>(
      `SELECT a.id_agendamento
       FROM agendamentos a
       INNER JOIN servicos s ON s.id_servico = a.id_servico
       WHERE a.id_profissional = ?
         AND a.situacao <> 'CANCELADO'
         AND a.data_hora < TIMESTAMPADD(MINUTE, ?, ?)
         AND TIMESTAMPADD(MINUTE, s.duracao_minutos, a.data_hora) > ?
       LIMIT 1`,
      [input.id_profissional, duration, sqlDateTime, sqlDateTime]
    );
    if (conflicts.length) {
      await connection.rollback();
      return jsonError("Este profissional já possui um atendimento nesse intervalo. Escolha outro horário.", 409);
    }

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO agendamentos (data_hora, observacao, id_cliente, id_profissional, id_servico)
       VALUES (?, ?, ?, ?, ?)`,
      [sqlDateTime, input.observacao || null, input.id_cliente, input.id_profissional, input.id_servico]
    );
    await connection.commit();
    return NextResponse.json({ id: result.insertId, message: "Agendamento registrado com sucesso." }, { status: 201 });
  } catch (error) {
    await connection.rollback();
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  } finally {
    connection.release();
  }
}
