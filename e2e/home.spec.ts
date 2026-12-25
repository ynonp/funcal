import { expect, test } from "@playwright/test";
import { createDb } from "../src/db";
import { events, users } from "../src/db/schema";

test("the public calendar shows a published event", async ({ page }) => {
  const db = createDb();
  db.delete(users).run();
  const owner = db.insert(users).values({ email: "e2e@example.com" }).returning().get();
  db.insert(events)
    .values({ ownerId: owner.id, title: "Picnic in the park", startsAt: new Date("2099-05-01T12:00:00Z") })
    .run();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "FunCal" })).toBeVisible();
  await expect(page.getByText("Picnic in the park")).toBeVisible();
});
