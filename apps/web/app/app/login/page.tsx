import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
      <Suspense
        fallback={
          <p className="text-sm text-zinc-500">Loading sign-in…</p>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
