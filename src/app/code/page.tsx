import CodeVisualizer from "@/components/code/CodeVisualizer";

export const metadata = {
  title: "Visualize my code",
  description: "Run Python in your browser and watch it step by step: variables, call stack, arrays, grids, graphs and trees.",
};

export default function CodePage() {
  return <CodeVisualizer />;
}
