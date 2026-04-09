"use client";

import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setMessage(null);

    let supabase;
    try {
      supabase = createClient();
    } catch {
      setStatus("idle");
      setMessage("Missing Supabase env vars. Add apps/web/.env.local.");
      return;
    }
    const origin = window.location.origin;
    const { error: signError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });

    if (signError) {
      setStatus("idle");
      setMessage(signError.message);
      return;
    }

    setStatus("sent");
    setMessage("Check your email for the sign-in link.");
  }

  return (
    <div className="mx-auto w-full max-w-sm space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Sign in
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          We&apos;ll email you a magic link (no password).
        </p>
      </div>

      {(error || message) && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            error || status === "idle"
              ? "bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200"
              : "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100"
          }`}
          role="alert"
        >
          {error === "config"
            ? "Supabase env vars are missing. Copy .env.example to .env.local."
            : error === "auth"
              ? "Missing auth code. Try signing in again."
              : error ?? message}
        </p>
      )}

      {status !== "sent" ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Email
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-amber-500/30 focus:ring-2 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-50"
              placeholder="you@example.com"
            />
          </label>
          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {status === "sending" ? "Sending…" : "Send magic link"}
          </button>
        </form>
      ) : null}

      <p className="text-center text-sm text-zinc-500">
        <Link href="/" className="font-medium text-amber-700 underline dark:text-amber-500">
          ← Back to home
        </Link>
      </p>
    </div>
  );
}
