"use client";
/** Submit button that asks for confirmation before running a destructive/outward action. */
export function ConfirmButton({ action, message, children, className }: { action: () => Promise<void>; message: string; children: React.ReactNode; className?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      <button className={className ?? "rounded-lg border border-line px-3 py-1.5 text-xs hover:bg-elevated"}>{children}</button>
    </form>
  );
}
