"use server";

import { getDb } from "@/db";
import { approveRegistration, normalizeEmail, requestRegistration } from "@/db/registration";

export type RegistrationState = {
  step: "email" | "code" | "done";
  email: string;
  message: string;
};

export async function register(_: RegistrationState, formData: FormData): Promise<RegistrationState> {
  const email = normalizeEmail(formData.get("email"));
  const step = formData.get("step") === "code" ? "code" : "email";
  if (!email) return { step: "email", email: "", message: "Enter a valid email address." };

  const key = process.env.RESEND_API_KEY;
  if (!key || (step === "email" && !process.env.RESEND_FROM_EMAIL)) {
    return { step, email, message: "Email service is not configured. Please try again later." };
  }

  if (step === "code") {
    const code = formData.get("code");
    if (typeof code === "string" && approveRegistration(getDb(), email, code.trim(), key)) {
      return { step: "done", email, message: "" };
    }
    return { step: "code", email, message: "That code is invalid or expired. Please try again or request a new code." };
  }

  const result = await requestRegistration(getDb(), email, key, async (recipient, code) => {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [recipient],
        subject: "Your FunCal verification code",
        text: `Your FunCal verification code is ${code}. It expires in 10 minutes.`,
      }),
    });
    if (!response.ok) throw new Error("Email delivery failed");
  });
  if (result === "registered") return { step: "email", email, message: "This email is already registered." };
  if (result === "wait") return { step: "code", email, message: "Please wait a minute before requesting another code." };
  if (result === "error") return { step: "email", email, message: "Could not send the code. Please try again later." };
  return { step: "code", email, message: "" };
}
