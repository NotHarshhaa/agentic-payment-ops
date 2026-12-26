"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/transactions", label: "Payments" },
  { href: "/audit", label: "Audit" },
];

/** Clear over the hero, frosted paper everywhere else. */
export function Nav({ reasoning }: { reasoning: string }) {
  const path = usePathname();
  const overHero = path === "/";
  return (
    <header
      className={
        overHero ? "absolute inset-x-0 top-0 z-20 text-white" : "sticky top-0 z-20 bg-paper/80 backdrop-blur-xl backdrop-saturate-150"
      }
    >
      <nav className="wrap flex h-17 items-center gap-4 sm:gap-7" aria-label="Main">
        <Link href="/" className="flex items-center" aria-label="Agentic Payment Ops, overview">
          <svg viewBox="0 0 22 16" className="h-6 w-8" shapeRendering="crispEdges" aria-hidden>
            <path fill="#ff5420" d="M0 1h15v4H0zM15 5h6v4h-6z" />
            <path fill={overHero ? "#ffb27a" : "#1b1a1d"} d="M6 12h15v4H6zM0 8h6v4H0z" />
          </svg>
        </Link>
        {LINKS.map(({ href, label }) => {
          const here = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={here ? "page" : undefined}
              className={`py-3 text-[15px] leading-none transition-colors ${
                here ? "font-[640]" : overHero ? "font-medium text-white/70 hover:text-white" : "font-medium text-mut hover:text-ink"
              }`}
            >
              {label}
            </Link>
          );
        })}
        <span className={`label ml-auto hidden sm:block ${overHero ? "text-white/70" : "text-mut"}`}>
          {reasoning === "rules" ? "Rule-based reasoning" : `Reasoning: ${reasoning}`}
        </span>
      </nav>
    </header>
  );
}
