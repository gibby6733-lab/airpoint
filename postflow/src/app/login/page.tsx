"use client";
import { useActionState } from "react";
import { signIn } from "./actions";

export default function Login() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <main className="min-h-dvh grid place-items-center p-6">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-2xl bg-card border border-line p-6 shadow-2xl">
        <h1 className="text-xl font-semibold">PostFlow</h1>
        <p className="text-sm text-fg2">Private workspace. Owner sign-in only.</p>
        <input name="email" type="email" autoComplete="email" required placeholder="Email" className="w-full rounded-lg bg-bg2 border border-line px-3 py-2" />
        <input name="password" type="password" autoComplete="current-password" required placeholder="Password" className="w-full rounded-lg bg-bg2 border border-line px-3 py-2" />
        {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-lg bg-accent hover:bg-accent-hover transition px-3 py-2 font-medium disabled:opacity-60">{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
