import Link from "next/link";

import type { Overview } from "@/lib/types";

/** The four totals an operator reads before anything else. Each one opens the payments behind it. */
export function Counters({ counters }: { counters: Overview["counters"] }) {
  const tiles = [
    { label: "Payments", value: counters.total, href: "/transactions" },
    { label: "Exceptions", value: counters.exceptions, href: "/transactions?view=attention&order=priority" },
    { label: "Need verification", value: counters.needs_verification, href: "/transactions?view=attention&action=HOLD_FOR_VERIFICATION" },
    { label: "Fully reconciled", value: counters.reconciled, href: "/transactions?view=settled&status=COMPLETED" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-card bg-line lg:grid-cols-4">
      {tiles.map(({ label, value, href }) => (
        <li key={label}>
          <Link href={href} className="block h-full bg-white px-6 py-6 transition-colors hover:bg-[#faf8f4] sm:px-7">
            <span className="title block text-[46px] sm:text-[54px]">{value.toLocaleString("en-IN")}</span>
            <span className="mt-1.5 block text-[16px] text-mut">{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
