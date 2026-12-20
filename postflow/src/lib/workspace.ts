import type { SupabaseClient } from "@supabase/supabase-js";
/** Single-owner workspace, created on first use. RLS guarantees only the owner sees rows. */
export async function getWorkspace(sb: SupabaseClient, ownerId: string) {
  const { data } = await sb.from("workspaces").select("id,timezone,emergency_stop").limit(1).maybeSingle();
  if (data) return data as { id: string; timezone: string; emergency_stop: boolean };
  const { data: created, error } = await sb.from("workspaces").insert({ owner_id: ownerId, name: "PostFlow" }).select("id,timezone,emergency_stop").single();
  if (error) throw new Error("Could not create workspace");
  return created as { id: string; timezone: string; emergency_stop: boolean };
}
