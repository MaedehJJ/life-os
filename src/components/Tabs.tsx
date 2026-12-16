"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Glyph, Mark } from "./glyphs";

const TABS = [
  { href: "/today", label: "Today", icon: "today" },
  { href: "/week", label: "Week", icon: "week" },

  { href: "/year", label: "Year", icon: "year" },
  { href: "/health", label: "Health", icon: "health" },
  { href: "/roadmap", label: "Roadmap", icon: "roadmap" },
  { href: "/more", label: "More", icon: "more" },
];

export default function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Main">
      <div className="rail-logo"><Mark size={44} /></div>
      {TABS.map((t) => {
        const on = path === t.href || path.startsWith(t.href + "/") || (t.href === "/year" && path.startsWith("/area")) ||
          (t.href === "/more" && ["/month", "/money", "/progress", "/reviews", "/goals", "/connections", "/inbox", "/resources"].some((p) => path.startsWith(p)));
        return (
          <Link key={t.href} href={t.href} className="tab" aria-current={on ? "page" : undefined}>
            <span className="pip" />
            <Glyph name={t.icon} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
