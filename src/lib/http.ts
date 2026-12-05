import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return jsonError("Verifique os campos informados.", 400, error.flatten().fieldErrors);
  }
  const code = (error as { code?: string } | null)?.code;
  if (code === "ER_DUP_ENTRY") return jsonError("Já existe um registro com esses dados.", 409);
  if (code === "ER_ROW_IS_REFERENCED_2") return jsonError("Não é possível excluir: existem registros vinculados.", 409);
  console.error("API error:", error);
  return jsonError("Não foi possível concluir a operação. Tente novamente.", 500);
}
