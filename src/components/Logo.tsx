/** Mark: three ink bars on paper, the tallest one marked in the accent color. */
export default function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="4" fill="var(--surface)" stroke="var(--fg)" strokeWidth="1.5" />
      <rect x="7" y="17" width="4" height="9" fill="var(--fg)" />
      <rect x="14" y="12" width="4" height="14" fill="var(--fg)" />
      <rect x="21" y="6" width="4" height="20" fill="var(--accent)" />
    </svg>
  );
}
