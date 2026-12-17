import Link from "next/link";

export const metadata = { title: "Visualize my code" };

export default function CodePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Visualize my code</h1>
      <p className="mt-2 text-muted">The Python tracer is being built and will appear here in the next update.</p>
      <Link href="/algorithms" className="mt-6 inline-block rounded-xl bg-accent px-5 py-3 text-accent-fg">
        Watch an algorithm meanwhile
      </Link>
    </main>
  );
}
