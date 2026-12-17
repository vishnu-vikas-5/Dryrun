import Link from "next/link";
import HomeDemo from "@/components/HomeDemo";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-16">
      <section className="flex flex-col items-center text-center">
        <p className="mb-3 rounded-full border border-border px-3 py-1 text-xs text-muted">Free · runs entirely in your browser</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
          See how it works.
          <br />
          <span className="text-accent">Then code it.</span>
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
          Watch classic algorithms run one step at a time, then paste your own Python and see every variable, pointer and call as it happens.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link
            href="/algorithms"
            className="rounded-2xl bg-accent px-7 py-4 text-base font-medium text-accent-fg shadow-sm transition hover:opacity-90"
          >
            Watch an algorithm
          </Link>
          <Link href="/code" className="rounded-2xl border border-border bg-surface px-7 py-4 text-base font-medium transition hover:bg-surface-2">
            Visualize my code
          </Link>
        </div>
      </section>
      <HomeDemo />
      <section className="grid gap-3 text-sm sm:grid-cols-3">
        {[
          ["Step through anything", "Play, pause, scrub and step back through every comparison, swap and visit."],
          ["Your code, traced", "Python runs in a sandbox in your browser. Nothing is uploaded or stored."],
          ["Made for phones too", "Install it as an app and keep learning offline."],
        ].map(([t, d]) => (
          <div key={t} className="card p-4">
            <h2 className="font-medium">{t}</h2>
            <p className="mt-1 text-muted">{d}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
