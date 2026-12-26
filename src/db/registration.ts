import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { Db } from "./index";
import { registrationCodes, users } from "./schema";

const CODE_LIFETIME = 10 * 60 * 1000;
const RESEND_DELAY = 60 * 1000;
const MAX_ATTEMPTS = 5;

export function normalizeEmail(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function hashCode(email: string, code: string, secret: string) {
  return createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
}

export async function requestRegistration(
  db: Db,
  email: string,
  secret: string,
  send: (email: string, code: string) => Promise<void>,
  now = new Date(),
) {
  const code = randomInt(0, 100_000_000).toString().padStart(8, "0");
  const codeHash = hashCode(email, code, secret);
  const result = db.transaction((tx) => {
    if (tx.select().from(users).where(eq(users.email, email)).get()) return "registered";
    const pending = tx.select().from(registrationCodes).where(eq(registrationCodes.email, email)).get();
    if (pending && now.getTime() - pending.requestedAt.getTime() < RESEND_DELAY) return "wait";
    tx.insert(registrationCodes)
      .values({ email, codeHash, requestedAt: now, expiresAt: new Date(now.getTime() + CODE_LIFETIME) })
      .onConflictDoUpdate({
        target: registrationCodes.email,
        set: { codeHash, requestedAt: now, expiresAt: new Date(now.getTime() + CODE_LIFETIME), attempts: 0 },
      })
      .run();
    return "sent";
  });
  if (result !== "sent") return result;

  try {
    await send(email, code);
  } catch {
    db.delete(registrationCodes)
      .where(and(eq(registrationCodes.email, email), eq(registrationCodes.codeHash, codeHash)))
      .run();
    return "error";
  }
  return "sent";
}

export function approveRegistration(db: Db, email: string, code: string, secret: string, now = new Date()) {
  if (!/^\d{8}$/.test(code)) return false;
  return db.transaction((tx) => {
    const pending = tx.select().from(registrationCodes).where(eq(registrationCodes.email, email)).get();
    if (!pending || pending.expiresAt.getTime() <= now.getTime() || pending.attempts >= MAX_ATTEMPTS) return false;
    const actual = Buffer.from(hashCode(email, code, secret), "hex");
    const expected = Buffer.from(pending.codeHash, "hex");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      tx.update(registrationCodes).set({ attempts: pending.attempts + 1 }).where(eq(registrationCodes.email, email)).run();
      return false;
    }
    tx.insert(users).values({ email }).onConflictDoNothing().run();
    tx.delete(registrationCodes).where(eq(registrationCodes.email, email)).run();
    return true;
  });
}
