"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen, Plus, LogOut } from "lucide-react";
import { NAV } from "./nav";
import { signOut } from "@/app/login/actions";

export function Sidebar() {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={`hidden md:flex flex-col bg-sidebar border-r border-line transition-[width] duration-200 ${collapsed ? "w-16" : "w-64"} shrink-0 h-dvh sticky top-0`}>
      <div className="px-4 py-4 font-semibold tracking-tight">{collapsed ? "PF" : "PostFlow"}</div>
      <Link href="/compose" className="mx-3 mb-3 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-accent to-accent2 py-2 text-sm font-medium">
        <Plus size={16} />{!collapsed && "Create Post"}
      </Link>
      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 pb-2">
        {NAV.map((g) => (
          <div key={g.group} className="mb-3">
            {!collapsed && <div className="px-2 py-1 text-[11px] uppercase tracking-wider text-muted">{g.group}</div>}
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = path === href || path.startsWith(href + "/");
              return (
                <Link key={href} href={href} title={label} aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition ${active ? "bg-elevated text-fg" : "text-fg2 hover:bg-card hover:text-fg"}`}>
                  <Icon size={18} />{!collapsed && label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-2 flex items-center gap-1">
        <form action={signOut} className="flex-1"><button className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-fg2 hover:bg-card"><LogOut size={18} />{!collapsed && "Sign out"}</button></form>
        <button onClick={() => setCollapsed((c) => !c)} aria-label="Collapse sidebar" className="rounded-lg p-2 text-fg2 hover:bg-card">{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
      </div>
    </aside>
  );
}
