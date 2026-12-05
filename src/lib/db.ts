import mysql, { type Pool } from "mysql2/promise";
import { getMySqlOptions } from "@/src/lib/db-options";

const globalForMySql = globalThis as typeof globalThis & { mysqlPool?: Pool };

function getPool(): Pool {
  if (!globalForMySql.mysqlPool) {
    // A conexão é criada sob demanda para que a etapa de build não exija as credenciais do banco.
    globalForMySql.mysqlPool = mysql.createPool(getMySqlOptions());
  }
  return globalForMySql.mysqlPool;
}

// Encaminha os métodos ao pool real apenas quando a rota efetivamente acessa o banco.
export const pool = new Proxy({} as Pool, {
  get(_target, property) {
    const instance = getPool();
    const value = Reflect.get(instance, property, instance) as unknown;
    return typeof value === "function" ? value.bind(instance) : value;
  }
});
