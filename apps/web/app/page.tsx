import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="border-b border-zinc-200 bg-white/80 px-6 py-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <span className="text-sm font-semibold tracking-tight">
            Load Vault
          </span>
          <nav className="flex gap-4 text-sm text-zinc-600 dark:text-zinc-400">
            <Link
              href="/app/login"
              className="font-medium text-zinc-900 hover:underline dark:text-zinc-100"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-16">
        <div className="max-w-2xl space-y-6">
          <p className="text-sm font-medium uppercase tracking-wider text-amber-700 dark:text-amber-500">
            Owner-operators & small fleets
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Load paperwork, organized and export-ready.
          </h1>
          <p className="text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
            Capture rate cons, BOLs, and PODs from the cab. Search and export
            packets from the office. Marketing site and web dashboard live here;
            mobile app lives in{" "}
            <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-sm dark:bg-zinc-800">
              apps/mobile
            </code>
            .
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/app"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              Dashboard
            </Link>
            <span className="inline-flex h-11 items-center rounded-lg border border-zinc-300 px-5 text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
              App Store & Play — coming soon
            </span>
          </div>
        </div>
      </main>
      <footer className="border-t border-zinc-200 px-6 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
        Document organization only — not legal or regulatory advice.
      </footer>
    </div>
  );
}
