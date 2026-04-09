import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function AppHome() {
  const configured =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const supabase = configured ? await createClient() : null;
  const user = supabase
    ? (await supabase.auth.getUser()).data.user
    : null;

  return (
    <div className="flex min-h-full flex-col bg-zinc-50 px-6 py-12 dark:bg-zinc-950">
      <div className="mx-auto w-full max-w-lg space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Web dashboard
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Loads, uploads, and export will plug in here with the same Supabase
            project as the Expo app.
          </p>
        </div>

        {!configured && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            Add{" "}
            <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">
              NEXT_PUBLIC_SUPABASE_*
            </code>{" "}
            to{" "}
            <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/60">
              apps/web/.env.local
            </code>
            .
          </p>
        )}

        <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-800 dark:bg-zinc-900">
          {!configured ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Configure Supabase to enable sign-in.
            </p>
          ) : user ? (
            <>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Signed in as
              </p>
              <p className="mt-1 font-medium text-zinc-900 dark:text-zinc-50">
                {user.email}
              </p>
              <form action="/auth/signout" method="post" className="mt-6">
                <button
                  type="submit"
                  className="text-sm font-medium text-amber-700 underline dark:text-amber-500"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                You&apos;re not signed in.
              </p>
              <Link
                href="/app/login"
                className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                Sign in
              </Link>
            </>
          )}
        </div>

        <p className="text-center text-sm">
          <Link
            href="/"
            className="font-medium text-amber-700 underline dark:text-amber-500"
          >
            ← Back to marketing site
          </Link>
        </p>
      </div>
    </div>
  );
}
