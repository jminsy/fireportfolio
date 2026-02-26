import Link from "next/link";
import { signIn, devLogin } from "@/app/actions/auth";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      {error && (
        <div className="mb-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}
      <form action={signIn} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm text-slate-400">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full rounded-lg border border-[var(--color-surface-600)] bg-[var(--color-surface-900)] px-4 py-2.5 text-white placeholder-slate-500 outline-none focus:border-[var(--color-accent)]"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm text-slate-400">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            className="w-full rounded-lg border border-[var(--color-surface-600)] bg-[var(--color-surface-900)] px-4 py-2.5 text-white placeholder-slate-500 outline-none focus:border-[var(--color-accent)]"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-[var(--color-accent)] py-2.5 font-semibold text-black transition hover:brightness-110"
        >
          Sign In
        </button>
      </form>
      {process.env.NODE_ENV === "development" && (
        <form action={devLogin} className="mt-4">
          <button
            type="submit"
            className="w-full rounded-lg border border-dashed border-slate-600 py-2.5 text-sm text-slate-500 transition hover:border-slate-400 hover:text-slate-300"
          >
            Dev Login (dev@local.test)
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-slate-400">
        Don&apos;t have an account?{" "}
        <Link href="/sign-up" className="text-[var(--color-accent)] hover:underline">
          Sign up
        </Link>
      </p>
    </>
  );
}
