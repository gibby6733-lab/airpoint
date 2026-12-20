export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card/50 p-10 text-center">
      <h2 className="font-medium">{title}</h2>
      <p className="mt-1 text-sm text-fg2 max-w-md mx-auto">{body}</p>
    </div>
  );
}
