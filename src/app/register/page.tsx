"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register, type RegistrationState } from "./actions";

const initialState: RegistrationState = { step: "email", email: "", message: "" };

export default function Register() {
  const [state, action, pending] = useActionState(register, initialState);

  return (
    <main className="mx-auto w-full max-w-md px-6 py-16">
      <Link href="/" className="text-sm text-zinc-500">← Back to calendar</Link>
      <h1 className="mt-6 text-3xl font-semibold">Join FunCal</h1>
      {state.step === "done" ? (
        <p className="mt-4" role="status">Your account is approved. Welcome to FunCal!</p>
      ) : (
        <>
          <p className="mt-2 text-zinc-500">
            {state.step === "email" ? "Enter your email and we’ll send you a verification code." : `Enter the code we sent to ${state.email}.`}
          </p>
          <form action={action} className="mt-8 space-y-4">
            <input type="hidden" name="step" value={state.step} />
            {state.step === "email" ? (
              <div>
                <label htmlFor="email" className="block text-sm font-medium">Email address</label>
                <input id="email" name="email" type="email" required maxLength={254} defaultValue={state.email}
                  autoComplete="email" className="mt-2 w-full rounded-lg border border-zinc-400 px-3 py-2" />
              </div>
            ) : (
              <div>
                <input type="hidden" name="email" value={state.email} />
                <label htmlFor="code" className="block text-sm font-medium">Verification code</label>
                <input id="code" name="code" required inputMode="numeric" pattern="[0-9]{8}" maxLength={8}
                  autoComplete="one-time-code" className="mt-2 w-full rounded-lg border border-zinc-400 px-3 py-2" />
              </div>
            )}
            {state.message && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
            <button disabled={pending} className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-50">
              {pending ? "Please wait…" : state.step === "email" ? "Send code" : "Approve account"}
            </button>
          </form>
          {state.step === "code" && (
            <form action={action} className="mt-4">
              <input type="hidden" name="email" value={state.email} />
              <input type="hidden" name="step" value="email" />
              <button disabled={pending} className="text-sm underline disabled:opacity-50">Send a new code</button>
            </form>
          )}
        </>
      )}
    </main>
  );
}
