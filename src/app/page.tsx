import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db";
import { listUpcomingEvents } from "@/db/events";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold">FunCal</h1>
      <p className="mt-2 text-zinc-500">A shared calendar anyone can publish to.</p>
      <Link href="/register" className="mt-4 inline-block underline">Register</Link>
      <Suspense fallback={<p className="mt-8">Loading events…</p>}>
        <UpcomingEvents />
      </Suspense>
    </main>
  );
}

async function UpcomingEvents() {
  await connection(); // read the database per request, not at build time
  const events = listUpcomingEvents(getDb());

  if (events.length === 0) return <p className="mt-8">No upcoming events yet.</p>;

  return (
    <ul className="mt-8 space-y-4">
      {events.map((event) => (
        <li key={event.id} className="rounded-lg border border-zinc-500/30 p-4">
          <h2 className="font-medium">{event.title}</h2>
          <time className="text-sm text-zinc-500" dateTime={event.startsAt.toISOString()}>
            {event.startsAt.toUTCString()}
          </time>
        </li>
      ))}
    </ul>
  );
}
