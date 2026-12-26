import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { expect, test, vi } from "vitest";
import { createDb } from "./index";
import { approveRegistration, normalizeEmail, requestRegistration } from "./registration";
import { registrationCodes, users } from "./schema";

function setup() {
  const db = createDb(":memory:");
  migrate(db, { migrationsFolder: "drizzle" });
  return db;
}

const email = "person@example.com";
const secret = "test-secret";
const now = new Date("2030-01-01T00:00:00Z");

test("normalizes and validates email addresses", () => {
  expect(normalizeEmail(" Person@Example.com ")).toBe(email);
  expect(normalizeEmail("not-an-email")).toBeNull();
  expect(normalizeEmail(null)).toBeNull();
});

test("creates an account only after the emailed code is approved, once", async () => {
  const db = setup();
  const send = vi.fn<(email: string, code: string) => Promise<void>>().mockResolvedValue(undefined);
  expect(await requestRegistration(db, email, secret, send, now)).toBe("sent");
  const code = send.mock.calls[0][1];
  expect(code).toMatch(/^\d{8}$/);
  expect(db.select().from(users).all()).toHaveLength(0);
  expect(db.select().from(registrationCodes).get()?.codeHash).not.toContain(code);
  expect(approveRegistration(db, email, "not-a-code", secret, now)).toBe(false);
  expect(approveRegistration(db, email, code, secret, now)).toBe(true);
  expect(db.select().from(users).all().map((user) => user.email)).toEqual([email]);
  expect(approveRegistration(db, email, code, secret, now)).toBe(false);
  expect(await requestRegistration(db, email, secret, send, now)).toBe("registered");
});

test("limits retries, expires codes, and replaces them after the resend delay", async () => {
  const db = setup();
  const send = vi.fn<(email: string, code: string) => Promise<void>>().mockResolvedValue(undefined);
  await requestRegistration(db, email, secret, send, now);
  const code = send.mock.calls[0][1];
  expect(await requestRegistration(db, email, secret, send, now)).toBe("wait");
  const wrong = code === "00000000" ? "00000001" : "00000000";
  for (let i = 0; i < 5; i++) expect(approveRegistration(db, email, wrong, secret, now)).toBe(false);
  expect(approveRegistration(db, email, code, secret, now)).toBe(false);
  const later = new Date(now.getTime() + 60_000);
  expect(await requestRegistration(db, email, secret, send, later)).toBe("sent");
  const nextCode = send.mock.calls[1][1];
  expect(db.select().from(registrationCodes).where(eq(registrationCodes.email, email)).get()?.attempts).toBe(0);
  expect(approveRegistration(db, email, nextCode, secret, new Date(later.getTime() + 600_000))).toBe(false);
  expect(db.select().from(users).all()).toHaveLength(0);
});

test("allows retry when email delivery fails", async () => {
  const db = setup();
  const fail = async () => { throw new Error("delivery failed"); };
  expect(await requestRegistration(db, email, secret, fail, now)).toBe("error");
  expect(db.select().from(registrationCodes).all()).toHaveLength(0);
  expect(await requestRegistration(db, email, secret, async () => {}, now)).toBe("sent");
});
