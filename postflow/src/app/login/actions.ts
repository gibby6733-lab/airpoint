"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { isOwner } from "@/lib/auth";

const schema = z.object({ email: z.string().email(), password: z.string().min(8) });

export async function signIn(_: { error?: string } | undefined, form: FormData) {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Enter a valid email and password." };
  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signInWithPassword(parsed.data);
  if (error || !isOwner(data.user?.id)) {
    await sb.auth.signOut();
    return { error: "Invalid credentials." }; // same message either way
  }
  redirect("/dashboard");
}
export async function signOut() {
  const sb = await supabaseServer(); await sb.auth.signOut(); redirect("/login");
}
