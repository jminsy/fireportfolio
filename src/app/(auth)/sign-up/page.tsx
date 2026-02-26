import Link from "next/link";
import { signUp } from "@/app/actions/auth";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <>
      {error && (
        <div className="mb-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-lg bg-green-500/10 px-4 py-3 text-sm text-green-400">
          {message}
        </div>
      )}
      <form action={signUp} className="space-y-4">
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
        <div>
          <label htmlFor="confirm-password" className="mb-1 block text-sm text-slate-400">
            Confirm Password
          </label>
          <input
            id="confirm-password"
            name="confirm-password"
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
          Create Account
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link href="/sign-in" className="text-[var(--color-accent)] hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
