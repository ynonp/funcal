import { asc, gte } from "drizzle-orm";
import type { Db } from "./index";
import { events } from "./schema";

export function listUpcomingEvents(db: Db, now = new Date()) {
  return db
    .select()
    .from(events)
    .where(gte(events.startsAt, now))
    .orderBy(asc(events.startsAt))
    .all();
}
