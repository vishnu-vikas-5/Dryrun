import { Suspense } from "react";
import BacktrackingVisualizer from "@/components/backtracking/BacktrackingVisualizer";

export const metadata = { title: "Backtracking" };

export default function Page() {
  return (
    <main className="mx-auto max-w-7xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="mb-3 text-xl font-semibold tracking-tight sm:text-2xl">Backtracking</h1>
      <Suspense>
        <BacktrackingVisualizer />
      </Suspense>
    </main>
  );
}
