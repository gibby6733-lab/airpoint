"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MOBILE_TABS } from "./nav";

export function MobileNav() {
  const path = usePathname();
  return (
    <nav aria-label="Mobile" className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-sidebar/95 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)]">
      {MOBILE_TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path.startsWith(t.href) ? "page" : undefined}
          className={`py-3 text-center text-xs ${t.label === "Create" ? "text-accent-hover font-semibold" : path.startsWith(t.href) ? "text-fg" : "text-fg2"}`}>{t.label}</Link>
      ))}
    </nav>
  );
}
