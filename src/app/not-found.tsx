import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
      <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-10 text-center shadow-2xl shadow-slate-950/40 backdrop-blur-lg">
        <h1 className="text-4xl font-semibold">Page not found</h1>
        <p className="mt-4 text-slate-300">The page you are trying to reach does not exist.</p>
        <Link href="/" className="mt-6 inline-flex rounded-full bg-brand-500 px-6 py-3 font-semibold text-white hover:bg-brand-600">
          Back home
        </Link>
      </div>
    </main>
  );
}
