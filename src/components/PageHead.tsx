/** Page title in the notebook style: a mono chapter label, a serif heading and one line of context. */
export default function PageHead({ chapter, title, children }: { chapter: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 sm:mb-6">
      <p className="label">{chapter}</p>
      <h1 className="mt-1.5 font-serif text-4xl leading-none sm:text-5xl">{title}</h1>
      {children && <p className="mt-2.5 max-w-2xl text-[15px] text-muted">{children}</p>}
    </div>
  );
}
