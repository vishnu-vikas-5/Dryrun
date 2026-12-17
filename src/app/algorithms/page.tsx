import Link from "next/link";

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
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Watch an algorithm</h1>
      <p className="mt-1 text-muted">Pick one to see it run step by step, with its code beside it.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {GROUPS.map((g) => (
          <div key={g.title} className="card flex flex-col p-5">
            <Link href={g.href} className="text-lg font-semibold hover:text-accent">
              {g.title}
            </Link>
            <p className="mt-1 text-sm text-muted">{g.desc}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {g.items.map(([label, id]) => (
                <Link
                  key={id}
                  href={`${g.href}?algo=${id}`}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
