import { Suspense } from "react";
import PageHead from "@/components/PageHead";
import PathfindingVisualizer from "@/components/pathfinding/PathfindingVisualizer";

export const metadata = { title: "Pathfinding" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <PageHead chapter="Chapter 02" title="Pathfinding">
        Draw walls, drag the start and end, and watch the search spread out until it finds a path.
      </PageHead>
      <Suspense>
        <PathfindingVisualizer />
      </Suspense>
    </main>
  );
}
