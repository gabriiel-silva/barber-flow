import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { z } from "zod";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";
const schema = z.object({
  nome: z.string().trim().min(2).max(80),
  descricao: z.string().trim().max(200).optional().or(z.literal("")),
  duracao_minutos: z.coerce.number().int().min(5).max(600),
  preco: z.coerce.number().min(0).max(99999999.99),
  ativo: z.boolean().default(true)
});

export async function GET() {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const [rows] = await pool.query<RowDataPacket[]>("SELECT id_servico, nome, descricao, duracao_minutos, preco, ativo FROM servicos ORDER BY nome");
    return NextResponse.json(rows);
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: NextRequest) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const input = schema.parse(await request.json());
    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO servicos (nome, descricao, duracao_minutos, preco, ativo) VALUES (?, ?, ?, ?, ?)",
      [input.nome, input.descricao || null, input.duracao_minutos, input.preco, input.ativo ? 1 : 0]
    );
    return NextResponse.json({ id: result.insertId, message: "Serviço cadastrado." }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}
