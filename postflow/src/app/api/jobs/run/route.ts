import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runDueJobs } from "@/lib/scheduling/worker";

export const maxDuration = 60;
// Called by a scheduler (Vercel Cron / any pinger) every minute. Auth: Bearer CRON_SECRET.
export async function GET(req: NextRequest) {
  const got = req.headers.get("authorization") ?? "", want = `Bearer ${process.env.CRON_SECRET ?? ""}`;
  if (!process.env.CRON_SECRET || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) return new NextResponse("Unauthorized", { status: 401 });
  return NextResponse.json(await runDueJobs());
}
