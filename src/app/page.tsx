import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 sm:px-6">
      <div className="max-w-2xl text-center">
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
          FIRE<span className="text-[var(--color-accent)]">portfolio</span>
        </h1>
        <p className="mt-4 text-lg text-slate-400">
          Track your portfolio. Plan your FIRE. Get AI insights.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/sign-up"
            className="w-full sm:w-auto rounded-lg bg-[var(--color-accent)] px-6 py-3 font-semibold text-black transition hover:brightness-110"
          >
            Get Started — Free
          </Link>
          <Link
            href="/sign-in"
            className="w-full sm:w-auto rounded-lg border border-slate-600 px-6 py-3 font-semibold text-slate-300 transition hover:border-slate-400"
          >
            Sign In
          </Link>
        </div>
        <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-left">
          <div>
            <h3 className="font-semibold text-white">Portfolio Tracking</h3>
            <p className="mt-1 text-sm text-slate-400">
              Stocks, crypto, ETFs, real estate — all in one dashboard with live prices.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-white">FIRE Calculator</h3>
            <p className="mt-1 text-sm text-slate-400">
              Lean, regular, fat, coast — know your number and when you&apos;ll hit it.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-white">AI Insights</h3>
            <p className="mt-1 text-sm text-slate-400">
              Portfolio analysis, rebalancing suggestions, and &ldquo;what if&rdquo; scenarios.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
