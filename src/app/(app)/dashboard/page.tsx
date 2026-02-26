import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fireProgress, projectionSeries } from "@/lib/fire/calculator";
import { SNAPSHOT_HISTORY_DAYS, PROJECTION_MIN_YEARS, PROJECTION_BUFFER_YEARS } from "@/lib/config/fire";
import { signOut } from "@/app/actions/auth";
import type { Tables } from "@/lib/supabase/database.types";
import type { FireType } from "@/types/portfolio";
import AssetList from "@/components/AssetList";
import RefreshPricesButton from "@/components/RefreshPricesButton";
import PortfolioDiversityChart from "@/components/charts/PortfolioDiversityChart";
import type { DiversitySlice } from "@/components/charts/PortfolioDiversityChart";
import NetWorthChart from "@/components/charts/NetWorthChart";
import type { NetWorthPoint } from "@/components/charts/NetWorthChart";
import FireProjectionChart from "@/components/charts/FireProjectionChart";
import type { AssetType, FireProjectionPoint } from "@/types/portfolio";


export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase
    .from("fire_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single<Tables<"fire_profiles">>();

  if (!profile) redirect("/onboarding");

  const { data: portfolio } = await supabase
    .from("portfolios")
    .select("*")
    .eq("user_id", user.id)
    .single<Tables<"portfolios">>();

  const [{ data: assets }, { data: snapshots }] = await Promise.all([
    portfolio
      ? supabase.from("assets").select("*").eq("portfolio_id", portfolio.id).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    portfolio
      ? supabase.from("snapshots").select("total_value, captured_at").eq("portfolio_id", portfolio.id).order("captured_at", { ascending: true }).limit(SNAPSHOT_HISTORY_DAYS)
      : Promise.resolve({ data: [] }),
  ]);

  const netWorth = assets?.reduce((sum, a) => sum + a.quantity * (a.current_price ?? 0), 0) ?? 0;
  const progress = fireProgress({ ...profile, fire_type: profile.fire_type as FireType }, netWorth);

  const FIRE_LABEL: Record<FireType, string> = {
    lean: "Lean FIRE", regular: "Regular FIRE", fat: "Fat FIRE",
    coast: "Coast FIRE", barista: "Barista FIRE",
  };
  const FIRE_COLOR: Record<FireType, string> = {
    lean: "var(--color-fire-lean)", regular: "var(--color-fire-regular)",
    fat: "var(--color-fire-fat)", coast: "var(--color-fire-coast)",
    barista: "var(--color-fire-coast)",
  };
  const fireType = profile.fire_type as FireType;

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  // FIRE projection data
  const annualExpenses = profile.monthly_expenses * 12;
  const annualSavings = profile.annual_income - annualExpenses;
  const yearsToProject = Math.max(PROJECTION_MIN_YEARS, profile.target_retirement_age - profile.current_age + PROJECTION_BUFFER_YEARS);
  const projectionData: FireProjectionPoint[] = projectionSeries(
    profile.current_age,
    netWorth,
    annualSavings,
    annualExpenses,
    profile.withdrawal_rate,
    profile.expected_return,
    profile.inflation_rate,
    yearsToProject,
  );

  // Net worth chart data from snapshots
  const netWorthData: NetWorthPoint[] = (snapshots ?? []).map(s => ({
    date: s.captured_at,
    totalValue: s.total_value,
  }));

  // Diversity chart data — group by asset type, filter zero-value
  const allocationByType = (assets ?? []).reduce<Record<string, number>>((acc, a) => {
    const value = a.quantity * (a.current_price ?? 0);
    acc[a.type] = (acc[a.type] ?? 0) + value;
    return acc;
  }, {});
  const diversityData: DiversitySlice[] = Object.entries(allocationByType)
    .filter(([, v]) => v > 0)
    .map(([type, value]) => ({ type: type as AssetType, value, percentage: (value / (netWorth || 1)) * 100 }))
    .sort((a, b) => b.value - a.value);

  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-6 sm:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-slate-400">{user.email}</p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-400"
          >
            Sign Out
          </button>
        </form>
      </div>

      {/* Portfolio */}
      <section className="mt-0">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            {portfolio?.name ?? "My Portfolio"}
          </h2>
          <div className="flex items-center gap-4">
            {assets && assets.length > 0 && (
              <div className="text-right">
                <p className="text-xs text-slate-500">Total Value</p>
                <p className="text-lg font-bold tabular-nums text-white">
                  {fmt(netWorth)}
                </p>
              </div>
            )}
            <RefreshPricesButton />
          </div>
        </div>

        {assets && assets.length > 0 ? (
          <AssetList assets={assets} />
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--color-surface-600)] px-6 py-8 text-center text-sm text-slate-500">
            No assets yet.{" "}
            <a href="/onboarding/assets" className="text-[var(--color-accent)] hover:underline">
              Add assets
            </a>
          </div>
        )}
      </section>

      {/* Diversity Chart */}
      {diversityData.length > 0 && (
        <section className="mt-6">
          <PortfolioDiversityChart
            data={diversityData}
            currency={portfolio?.currency ?? "USD"}
          />
        </section>
      )}

      {/* FIRE Projection Chart */}
      <section className="mt-6">
        <FireProjectionChart
          data={projectionData}
          fireColor={FIRE_COLOR[fireType]}
          currency={portfolio?.currency ?? "USD"}
        />
      </section>

      {/* Net Worth Chart */}
      <section className="mt-6">
        <NetWorthChart
          data={netWorthData}
          fireNumber={progress.fireNumber}
          fireColor={FIRE_COLOR[fireType]}
          currency={portfolio?.currency ?? "USD"}
        />
      </section>

      {/* FIRE Progress */}
      <section className="mt-6 rounded-xl bg-[var(--color-surface-800)] p-6">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide" style={{ color: FIRE_COLOR[fireType] }}>
              {FIRE_LABEL[fireType]}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {fmt(progress.fireNumber)}
            </p>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-2xl font-bold text-white">{progress.percentage.toFixed(1)}%</p>
            <p className="text-xs text-slate-500 mt-0.5">{fmt(netWorth)} saved</p>
          </div>
        </div>

        {/* Bar */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-600)]">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${Math.min(progress.percentage, 100)}%`, background: FIRE_COLOR[fireType] }}
          />
        </div>

        {/* Stats row */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4 text-center text-sm">
          <div>
            <p className="text-slate-500 text-xs">Years to FIRE</p>
            <p className="mt-0.5 font-semibold tabular-nums text-white">
              {progress.yearsToFire === null ? "—" : progress.yearsToFire === 0 ? "Now" : progress.yearsToFire}
            </p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Monthly gap</p>
            <p className="mt-0.5 font-semibold tabular-nums text-white">
              {progress.monthlyGap === 0 ? "On track" : fmt(progress.monthlyGap)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">Coast FIRE</p>
            <p className="mt-0.5 font-semibold tabular-nums" style={{ color: progress.isCoastFire ? "var(--color-accent)" : "white" }}>
              {progress.isCoastFire ? "Reached" : fmt(progress.coastFireNumber)}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

