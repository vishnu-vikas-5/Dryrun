export interface AlgoInfo {
  name: string;
  time: { best: string; average: string; worst: string };
  space: string;
  explain: [string, string, string];
}

export default function InfoPanel({ info }: { info: AlgoInfo }) {
  return (
    <div className="card p-4">
      <h2 className="text-base font-semibold">{info.name}</h2>
      <ul className="mt-2 space-y-1 text-sm text-muted">
        {info.explain.map((e, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
            <span>{e}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
        {(
          [
            ["Best", info.time.best],
            ["Average", info.time.average],
            ["Worst", info.time.worst],
            ["Space", info.space],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="rounded-lg bg-surface-2 px-1 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="mt-0.5 font-mono text-[13px] text-fg">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
