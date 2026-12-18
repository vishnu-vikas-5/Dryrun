export interface AlgoInfo {
  name: string;
  time: { best: string; average: string; worst: string };
  space: string;
  explain: [string, string, string];
}

export default function InfoPanel({ info }: { info: AlgoInfo }) {
  return (
    <div className="card p-4 sm:p-5">
      <h2 className="font-serif text-2xl leading-tight">{info.name}</h2>
      <ol className="mt-2 space-y-1.5 text-[15px] leading-snug text-muted">
        {info.explain.map((e, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-4 shrink-0 pt-[3px] font-mono text-xs text-accent">{i + 1}.</span>
            <span>{e}</span>
          </li>
        ))}
      </ol>
      <dl className="mt-4 grid grid-cols-4 border-t border-border pt-3 text-xs">
        {(
          [
            ["Best", info.time.best],
            ["Average", info.time.average],
            ["Worst", info.time.worst],
            ["Space", info.space],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="min-w-0 border-l border-border pl-2 first:border-l-0 first:pl-0">
            <dt className="label text-[10px]">{k}</dt>
            <dd className="mt-1 truncate font-mono text-[13px] text-fg">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
