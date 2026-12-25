import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { expect, test } from "vitest";
import { listUpcomingEvents } from "./events";
import { createDb } from "./index";
import { events, users } from "./schema";

test("lists only upcoming events, soonest first", () => {
  const db = createDb(":memory:");
  migrate(db, { migrationsFolder: "drizzle" });

  const owner = db.insert(users).values({ email: "a@example.com" }).returning().get();
  const add = (title: string, startsAt: string) =>
    db.insert(events).values({ ownerId: owner.id, title, startsAt: new Date(startsAt) }).run();
  add("past", "2029-01-01T00:00:00Z");
  add("later", "2031-01-01T00:00:00Z");
  add("sooner", "2030-06-01T00:00:00Z");

  const titles = listUpcomingEvents(db, new Date("2030-01-01T00:00:00Z")).map((e) => e.title);
  expect(titles).toEqual(["sooner", "later"]);
});
