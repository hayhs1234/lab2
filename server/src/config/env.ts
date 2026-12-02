import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const databaseUrl = requireEnv(
  "DATABASE_URL",
  "postgresql://postgres:postgres@localhost:5432/roombook",
);

const isLocalhost =
  databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");

export const env = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  jwtSecret: requireEnv("JWT_SECRET", "roombook-dev-secret"),
  db: {
    connectionString: databaseUrl,
    ssl:
      process.env.DB_SSL !== undefined
        ? process.env.DB_SSL === "true"
        : !isLocalhost,
  },
};
