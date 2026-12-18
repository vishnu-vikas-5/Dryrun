import { Suspense } from "react";
import PageHead from "@/components/PageHead";
import SortingVisualizer from "@/components/sorting/SortingVisualizer";

export const metadata = { title: "Sorting" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <PageHead chapter="Chapter 01" title="Sorting">
        Pick an algorithm, then play, pause or step through it. The code on the right follows along.
      </PageHead>
      <Suspense>
        <SortingVisualizer />
      </Suspense>
    </main>
  );
}
