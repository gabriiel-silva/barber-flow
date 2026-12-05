import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { pool } from "@/src/lib/db";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/src/lib/auth";
import { jsonError, handleApiError } from "@/src/lib/http";
import type { RowDataPacket } from "mysql2";

export const runtime = "nodejs";

const schema = z.object({
  email: z.email().transform((value) => value.toLowerCase().trim()),
  password: z.string().min(1).max(200)
});

type UserRow = RowDataPacket & { id_usuario: number; nome: string; email: string; senha_hash: string; ativo: number };

export async function POST(request: NextRequest) {
  try {
    const input = schema.parse(await request.json());
    if (process.env.DEMO_MODE === "true") {
      const demoEmail = (process.env.ADMIN_EMAIL ?? "admin@barbearia.com").toLowerCase().trim();
      const demoPassword = process.env.ADMIN_PASSWORD ?? "teste123";
      if (input.email !== demoEmail || input.password !== demoPassword) return jsonError("E-mail ou senha inválidos.", 401);
      const token = await createSession({ id: 1, name: process.env.ADMIN_NAME ?? "Administrador", email: demoEmail });
      const response = NextResponse.json({ user: { name: process.env.ADMIN_NAME ?? "Administrador", email: demoEmail } });
      response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
      return response;
    }
    const [rows] = await pool.execute<UserRow[]>(
      "SELECT id_usuario, nome, email, senha_hash, ativo FROM usuarios WHERE email = ? LIMIT 1",
      [input.email]
    );
    const user = rows[0];
    if (!user || !user.ativo || !(await bcrypt.compare(input.password, user.senha_hash))) {
      return jsonError("E-mail ou senha inválidos.", 401);
    }
    const token = await createSession({ id: Number(user.id_usuario), name: user.nome, email: user.email });
    const response = NextResponse.json({ user: { name: user.nome, email: user.email } });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Corpo da requisição inválido.");
    return handleApiError(error);
  }
}
