import { Suspense } from "react";
import PathfindingVisualizer from "@/components/pathfinding/PathfindingVisualizer";

export const metadata = { title: "Pathfinding" };

export default function Page() {
  return (
    <main className="mx-auto max-w-7xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="mb-3 text-xl font-semibold tracking-tight sm:text-2xl">Pathfinding</h1>
      <Suspense>
        <PathfindingVisualizer />
      </Suspense>
    </main>
  );
}
