import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

/** The SQLite file to use. Creates its directory if it is missing. */
export function databasePath() {
  const path = resolve(/*turbopackIgnore: true*/ process.env.DATABASE_PATH || "data/funcal.db");
  mkdirSync(dirname(path), { recursive: true });
  return path;
}
