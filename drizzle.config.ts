import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

const databaseUrl = process.env.DATABASE_URL;

const config = databaseUrl.startsWith('sqlite:') 
  ? defineConfig({
      out: "./migrations",
      schema: "./shared/schema.ts",
      dialect: "sqlite",
      dbCredentials: {
        url: databaseUrl.replace('sqlite:', ''),
      },
    })
  : defineConfig({
      out: "./migrations",
      schema: "./shared/schema.ts",
      dialect: "postgresql",
      dbCredentials: {
        url: databaseUrl,
      },
    });

export default config;
