export const dynamic = "force-dynamic";
import { greeting } from "@/lib/scheduling/time";
import { EmptyState } from "@/components/EmptyState";

const CARDS = ["Total followers","Total views","Impressions","Engagement rate","Scheduled","Published","Pending approvals","Failed"];

export default function Dashboard() {
  const zone = process.env.DEFAULT_TIMEZONE ?? "America/New_York";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{greeting(new Date(), zone, "Gibson")}</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {CARDS.map((c) => (
          <div key={c} className="rounded-2xl bg-card border border-line p-4">
            <div className="text-xs text-muted">{c}</div>
            <div className="mt-2 text-2xl font-semibold text-fg2" title="No data yet">—</div>
          </div>
        ))}
      </div>
      <EmptyState title="No accounts connected yet" body="Connect Instagram, TikTok, YouTube or X to see real analytics here. PostFlow never shows placeholder numbers." />
    </div>
  );
}
