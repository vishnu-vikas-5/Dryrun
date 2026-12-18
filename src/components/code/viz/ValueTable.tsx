import type { Value } from "@/lib/tracer/types";
import { indexRefs, items, preview } from "@/lib/viz/shapes";

/** Fallback: a readable key/value table. */
export default function ValueTable({ value }: { value: Value }) {
  const refs = indexRefs(value);
  let rows: [string, string][] = [];
  if (value.t === "dict") rows = value.entries.map(([k, v]) => [preview(k, refs), preview(v, refs)]);
  else if (value.t === "obj") rows = Object.entries(value.attrs).map(([k, v]) => [k, preview(v, refs)]);
  else if (items(value)) rows = items(value)!.map((v, i) => [String(i), preview(v, refs)]);
  else return <p className="break-all font-mono text-sm">{preview(value, refs)}</p>;

  const more = (value.t === "dict" || value.t === "list" || value.t === "tuple" || value.t === "set" || value.t === "deque") && value.len > rows.length ? value.len - rows.length : 0;
  if (!rows.length) return <p className="font-mono text-sm text-muted">{preview(value)} (empty)</p>;
  return (
    <div className="max-h-64 overflow-auto rounded-[4px] border border-border">
      <table className="w-full text-left font-mono text-[13px]">
        <thead className="sticky top-0 bg-surface-2 text-xs text-muted">
          <tr>
            <th className="px-2 py-1 font-medium">{value.t === "dict" ? "key" : value.t === "obj" ? "attribute" : "index"}</th>
            <th className="px-2 py-1 font-medium">value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, v], i) => (
            <tr key={i} className="border-t border-border">
              <td className="whitespace-nowrap px-2 py-1 align-top text-accent">{k}</td>
              <td className="break-all px-2 py-1">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {more > 0 && <p className="border-t border-border px-2 py-1 text-xs text-muted">… {more} more not recorded</p>}
    </div>
  );
}
