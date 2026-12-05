import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { z } from "zod";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";
const schema = z.object({ nome: z.string().trim().min(2).max(100), telefone: z.string().trim().max(20).optional().or(z.literal("")), ativo: z.boolean().default(true) });

export async function GET() {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const [rows] = await pool.query<RowDataPacket[]>("SELECT id_profissional, nome, telefone, ativo FROM profissionais ORDER BY nome");
    return NextResponse.json(rows);
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: NextRequest) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const input = schema.parse(await request.json());
    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO profissionais (nome, telefone, ativo) VALUES (?, ?, ?)",
      [input.nome, input.telefone || null, input.ativo ? 1 : 0]
    );
    return NextResponse.json({ id: result.insertId, message: "Profissional cadastrado." }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}
