import { Suspense } from "react";
import PageHead from "@/components/PageHead";
import BacktrackingVisualizer from "@/components/backtracking/BacktrackingVisualizer";

export const metadata = { title: "Backtracking" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <PageHead chapter="Chapter 03" title="Backtracking">
        Each choice adds a branch. Dead ends get pruned, and the search backs up to try the next option.
      </PageHead>
      <Suspense>
        <BacktrackingVisualizer />
      </Suspense>
    </main>
  );
}
