import { pool } from "../src/config/db.js";
import { readdir, readFile } from "node:fs/promises";

async function migrate() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT NOW()
      )
    `);

    console.log("Migration tracking table ready");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

const existingMigrations = await pool.query(
  "SELECT name FROM schema_migrations"
);

if (existingMigrations.rows.length === 0) {
  for (let i = 1; i <= 10; i++) {
    const name = `${String(i).padStart(3, "0")}_`;

    const files = await readdir("../migrations");
    const migration = files.find((file) => file.startsWith(name));

    if (!migration) {
      throw new Error(`Migration ${name} not found`);
    }

    await pool.query(
      "INSERT INTO schema_migrations (name) VALUES ($1)",
      [migration]
    );
  }
}

migrate();