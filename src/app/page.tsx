import Link from "next/link";
import HomeDemo from "@/components/HomeDemo";

const CONTENTS = [
  {
    n: "01",
    title: "Sorting",
    href: "/algorithms/sorting",
    body: "Bubble, selection, insertion, merge, quick and heap sort, one comparison at a time.",
  },
  {
    n: "02",
    title: "Pathfinding",
    href: "/algorithms/pathfinding",
    body: "Draw walls, drop a start and an end, and watch BFS, DFS, Dijkstra and A* search the grid.",
  },
  {
    n: "03",
    title: "Backtracking",
    href: "/algorithms/backtracking",
    body: "N-Queens, subsets and permutations as a decision tree that grows, backs up and prunes.",
  },
  {
    n: "04",
    title: "Your own code",
    href: "/code",
    body: "Paste Python and replay it line by line, with arrays, grids, graphs and trees drawn for you.",
  },
];

export default function Home() {
  return (
    <main className="flex-1">
      <section className="paper-grid border-b border-border">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14">
          <div>
            <p className="label">An algorithm notebook that runs itself</p>
            <h1 className="mt-4 font-serif text-[3.25rem] leading-[0.98] tracking-[-0.01em] sm:text-7xl">
              See how it works.
              <br />
              <em className="text-accent">Then code it.</em>
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">
              Watch classic algorithms run one step at a time. Then bring your own Python and see every variable, pointer and call as it
              happens.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/algorithms" className="btn btn-ink h-12 px-6 text-[15px]">
                Watch an algorithm <span aria-hidden="true">→</span>
              </Link>
              <Link href="/code" className="btn h-12 px-6 text-[15px]">
                Visualize my code
              </Link>
            </div>
            <p className="mt-5 font-mono text-xs text-muted">Free, no sign-up. Your code never leaves this browser.</p>
          </div>
          <HomeDemo />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex items-baseline justify-between border-b border-fg pb-3">
          <h2 className="font-serif text-3xl">Contents</h2>
          <span className="label">4 chapters</span>
        </div>
        <ol>
          {CONTENTS.map((c) => (
            <li key={c.n} className="border-b border-border">
              <Link
                href={c.href}
                className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-3 py-5 sm:grid-cols-[4rem_14rem_1fr_auto] sm:gap-x-6"
              >
                <span className="font-mono text-sm text-muted">{c.n}</span>
                <span className="text-lg font-medium transition-colors group-hover:text-accent">{c.title}</span>
                <span className="col-start-2 mt-1 text-[15px] text-muted sm:col-start-3 sm:mt-0">{c.body}</span>
                <span
                  aria-hidden="true"
                  className="col-start-3 row-start-1 text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent sm:col-start-4"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ol>

        <div className="mt-14 grid gap-8 text-[15px] sm:grid-cols-3 sm:gap-10">
          {[
            ["Step through anything", "Play, pause, scrub and step back. Every frame shows the line of code that made it."],
            ["Nothing to install", "Python runs in a sandbox inside your browser. Nothing is uploaded or stored."],
            ["Works on your phone", "Add it to your home screen and keep using it offline."],
          ].map(([t, d]) => (
            <div key={t} className="border-l-2 border-accent pl-4">
              <h3 className="font-medium">{t}</h3>
              <p className="mt-1 text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 font-mono text-xs text-muted sm:px-6">
          <span>dryrun · see how it works, then code it</span>
          <span>runs entirely in your browser</span>
        </div>
      </footer>
    </main>
  );
}
