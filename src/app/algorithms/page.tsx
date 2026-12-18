import Link from "next/link";
import PageHead from "@/components/PageHead";

export const metadata = { title: "Algorithms" };

const GROUPS = [
  {
    title: "Sorting",
    href: "/algorithms/sorting",
    desc: "Bars swap places as each algorithm compares and moves values.",
    items: [
      ["Bubble", "bubble"],
      ["Selection", "selection"],
      ["Insertion", "insertion"],
      ["Merge", "merge"],
      ["Quick", "quick"],
      ["Heap", "heap"],
    ],
  },
  {
    title: "Pathfinding",
    href: "/algorithms/pathfinding",
    desc: "Draw walls on a grid and watch the search spread out to find a path.",
    items: [
      ["BFS", "bfs"],
      ["DFS", "dfs"],
      ["Dijkstra", "dijkstra"],
      ["A*", "astar"],
    ],
  },
  {
    title: "Backtracking",
    href: "/algorithms/backtracking",
    desc: "A decision tree grows as choices are made, explored, taken back and pruned.",
    items: [
      ["N-Queens", "nqueens"],
      ["Subsets", "subsets"],
      ["Permutations", "permutations"],
    ],
  },
];

export default function AlgorithmsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <PageHead chapter="Chapters 01 to 03" title="Watch an algorithm">
        Pick one to see it run step by step, with its code beside it and the current line marked.
      </PageHead>
      <ol className="border-t border-fg">
        {GROUPS.map((g, gi) => (
          <li key={g.title} className="grid gap-x-6 gap-y-2 border-b border-border py-6 sm:grid-cols-[4rem_1fr]">
            <span className="font-mono text-sm text-muted">0{gi + 1}</span>
            <div>
              <Link href={g.href} className="group inline-flex items-baseline gap-2">
                <h2 className="font-serif text-3xl leading-none transition-colors group-hover:text-accent">{g.title}</h2>
                <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent">
                  →
                </span>
              </Link>
              <p className="mt-2 text-[15px] text-muted">{g.desc}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {g.items.map(([label, id]) => (
                  <Link key={id} href={`${g.href}?algo=${id}`} className="btn h-9 px-3 text-sm font-normal">
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
