import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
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
  ativo: z.boolean()
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) return jsonError("Identificador inválido.");
    const input = schema.parse(await request.json());
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE servicos SET nome=?, descricao=?, duracao_minutos=?, preco=?, ativo=? WHERE id_servico=?",
      [input.nome, input.descricao || null, input.duracao_minutos, input.preco, input.ativo ? 1 : 0, id]
    );
    if (!result.affectedRows) return jsonError("Serviço não encontrado.", 404);
    return NextResponse.json({ message: "Serviço atualizado." });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}
