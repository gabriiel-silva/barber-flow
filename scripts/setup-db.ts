import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { getMySqlOptions } from "../src/lib/db-options";

async function main() {
  const options = { ...getMySqlOptions(), multipleStatements: true };
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.AUTH_SECRET) {
    throw new Error("Defina ADMIN_EMAIL, ADMIN_PASSWORD e AUTH_SECRET antes de executar o setup.");
  }
  if (process.env.ADMIN_PASSWORD.length < 10) throw new Error("ADMIN_PASSWORD deve ter pelo menos 10 caracteres.");
  if (process.env.AUTH_SECRET.length < 32) throw new Error("AUTH_SECRET deve ter pelo menos 32 caracteres.");

  const connection = await mysql.createConnection(options);
  try {
    const schema = await readFile(path.join(process.cwd(), "sql", "schema.sql"), "utf8");
    await connection.query(schema);

    const name = process.env.ADMIN_NAME ?? "Administrador";
    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await connection.execute(
      `INSERT INTO usuarios (nome, email, senha_hash, ativo)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE nome = VALUES(nome), senha_hash = VALUES(senha_hash), ativo = 1`,
      [name, email, hash]
    );
    await connection.execute(
      `INSERT INTO profissionais (nome, ativo)
       SELECT 'Profissional principal', 1
       WHERE NOT EXISTS (SELECT 1 FROM profissionais)`
    );
    await connection.execute(
      `INSERT INTO servicos (nome, descricao, duracao_minutos, preco, ativo)
       SELECT 'Corte masculino', 'Serviço inicial de exemplo; ajuste para a realidade da barbearia.', 40, 35.00, 1
       WHERE NOT EXISTS (SELECT 1 FROM servicos)`
    );
    await connection.execute(
      `INSERT INTO servicos (nome, descricao, duracao_minutos, preco, ativo)
       SELECT 'Barba', 'Serviço inicial de exemplo; ajuste para a realidade da barbearia.', 30, 25.00, 1
       WHERE (SELECT COUNT(*) FROM servicos) = 1`
    );
    console.log("Banco preparado. Tabelas criadas e administrador inicial configurado.");
    console.log(`Login inicial: ${email}`);
    console.log("Altere os dados de exemplo na aplicação antes de utilizar em produção.");
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("Falha ao preparar o banco MySQL:", error);
  process.exitCode = 1;
});
