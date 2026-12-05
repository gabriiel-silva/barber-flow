import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { z } from "zod";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";

const clientSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome.").max(100),
  telefone: z.string().trim().min(8, "Informe um telefone válido.").max(20),
  email: z.union([z.literal(""), z.email()]).optional().transform((value) => value || null)
});

export async function GET(request: NextRequest) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const search = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id_cliente, nome, telefone, email, DATE_FORMAT(criado_em, '%Y-%m-%d %H:%i:%s') AS criado_em
       FROM clientes WHERE (? = '' OR nome LIKE ? OR telefone LIKE ? OR email LIKE ?)
       ORDER BY nome LIMIT 300`,
      [search, `%${search}%`, `%${search}%`, `%${search}%`]
    );
    return NextResponse.json(rows);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const input = clientSchema.parse(await request.json());
    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO clientes (nome, telefone, email) VALUES (?, ?, ?)",
      [input.nome, input.telefone, input.email]
    );
    return NextResponse.json({ id: result.insertId, message: "Cliente cadastrado com sucesso." }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}
