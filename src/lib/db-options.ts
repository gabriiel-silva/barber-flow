export function getMySqlOptions() {
  const common = {
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT ?? 2),
    maxIdle: 2,
    idleTimeout: 60_000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    timezone: "Z" as const,
    dateStrings: true
  };

  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    const url = new URL(databaseUrl);
    if (url.protocol !== "mysql:") throw new Error("DATABASE_URL deve utilizar o protocolo mysql://.");
    const sslParam = url.searchParams.get("ssl");
    let ssl: { rejectUnauthorized: boolean } | undefined;
    if (sslParam) {
      try {
        const parsed = JSON.parse(sslParam);
        ssl = { rejectUnauthorized: parsed.rejectUnauthorized !== false };
      } catch {
        ssl = { rejectUnauthorized: sslParam !== "false" };
      }
    } else if (process.env.DB_SSL === "true" || url.searchParams.get("ssl-mode")?.toUpperCase() === "REQUIRED" || url.searchParams.get("sslmode")?.toUpperCase() === "REQUIRED") {
      ssl = { rejectUnauthorized: true };
    }
    return {
      ...common,
      connectionLimit: Number(url.searchParams.get("connection_limit") ?? common.connectionLimit),
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.replace(/^\//, "")),
      ssl
    };
  }

  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) {
    throw new Error("Configure DATABASE_URL ou DB_HOST, DB_USER e DB_NAME no ambiente.");
  }
  return {
    ...common,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined
  };
}
