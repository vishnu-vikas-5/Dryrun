/**
 * Lets algorithm sources tag lines with `#@name` markers. The markers are
 * stripped from the displayed code and turned into a name -> line map, so step
 * recorders never hard-code line numbers.
 */
export interface TaggedCode<K extends string = string> {
  code: string;
  L: Record<K, number>;
}

export function defineCode<K extends string>(src: string): TaggedCode<K> {
  const lines = src.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  const L = {} as Record<K, number>;
  const out = lines.map((line, i) => {
    const m = line.match(/\s*#@([A-Za-z0-9_]+)\s*$/);
    if (!m) return line;
    L[m[1] as K] = i + 1;
    return line.slice(0, m.index).replace(/\s+$/, "");
  });
  return { code: out.join("\n"), L };
}
