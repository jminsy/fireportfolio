export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl bg-[var(--color-surface-800)] p-6 sm:p-8 shadow-xl">
        <h1 className="mb-8 text-center text-2xl font-bold text-white">
          FIRE<span className="text-[var(--color-accent)]">portfolio</span>
        </h1>
        {children}
      </div>
    </main>
  );
}
