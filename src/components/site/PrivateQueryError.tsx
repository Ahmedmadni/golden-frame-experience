export function PrivateQueryError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-2xl rounded-2xl border border-border bg-card/30 px-6 py-14 text-center">
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="mt-3 text-sm text-muted-foreground">We could not load this information. Please try again.</p>
      <button type="button" onClick={onRetry} className="mt-5 rounded-full border border-gold px-5 py-2 text-sm text-gold">Retry</button>
    </div>
  );
}
