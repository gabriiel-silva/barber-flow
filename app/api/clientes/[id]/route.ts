import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { z } from "zod";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";

const schema = z.object({
  nome: z.string().trim().min(2).max(100),
  telefone: z.string().trim().min(8).max(20),
  email: z.union([z.literal(""), z.email()]).optional().transform((value) => value || null)
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) return jsonError("Identificador inválido.");
    const input = schema.parse(await request.json());
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE clientes SET nome = ?, telefone = ?, email = ? WHERE id_cliente = ?",
      [input.nome, input.telefone, input.email, id]
    );
    if (!result.affectedRows) return jsonError("Cliente não encontrado.", 404);
    return NextResponse.json({ message: "Cliente atualizado com sucesso." });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) return jsonError("Identificador inválido.");
    const [result] = await pool.execute<ResultSetHeader>("DELETE FROM clientes WHERE id_cliente = ?", [id]);
    if (!result.affectedRows) return jsonError("Cliente não encontrado.", 404);
    return NextResponse.json({ message: "Cliente excluído com sucesso." });
  } catch (error) {
    return handleApiError(error);
  }
}
