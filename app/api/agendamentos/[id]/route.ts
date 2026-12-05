import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { z } from "zod";
import { pool } from "@/src/lib/db";
import { getSession } from "@/src/lib/auth";
import { isAppointmentStatus } from "@/src/lib/domain/appointments";
import { jsonError, handleApiError } from "@/src/lib/http";

export const runtime = "nodejs";
const schema = z.object({ situacao: z.enum(["AGENDADO", "CONCLUIDO", "CANCELADO"]) });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSession())) return jsonError("Não autenticado.", 401);
  try {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) return jsonError("Identificador inválido.");
    const input = schema.parse(await request.json());
    if (!isAppointmentStatus(input.situacao)) return jsonError("Situação inválida.");
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE agendamentos SET situacao = ? WHERE id_agendamento = ?",
      [input.situacao, id]
    );
    if (!result.affectedRows) return jsonError("Agendamento não encontrado.", 404);
    return NextResponse.json({ message: "Situação do agendamento atualizada." });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}
