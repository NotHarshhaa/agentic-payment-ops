import Link from "next/link";

import { actionSentence, dayAndTime, merchant, money } from "@/lib/format";
import type { CaseSummary } from "@/lib/types";

import { StatusPill } from "./badges";

export function PaymentTable({ items }: { items: CaseSummary[] }) {
  return (
    <div className="card overflow-hidden">
      <ul>
        {items.map((item) => (
          <li key={item.case_id} className="border-b border-line last:border-0">
            <Link
              href={`/transactions/${encodeURIComponent(item.case_id)}`}
              className="grid gap-x-6 gap-y-1.5 px-5 py-4 transition-colors hover:bg-[#faf8f4] sm:px-7 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.8fr)_170px_minmax(0,1.5fr)] md:items-center"
            >
              <span className="min-w-0">
                <b className="block text-[17px] leading-tight font-[640] tracking-[-0.02em]">{item.case_id}</b>
                <span className="mt-0.5 block truncate text-[14.5px] text-mut">
                  {merchant(item.merchant_id)}, {dayAndTime(item.first_event_at)}
                </span>
              </span>
              <span className="text-[17px] font-[560] tracking-[-0.015em] tabular-nums md:text-right">
                {money(item.amount_minor, item.currency)}
              </span>
              <span>
                <StatusPill status={item.status} />
              </span>
              <span className="min-w-0">
                <b className="block text-[15.5px] leading-tight font-[620]">{actionSentence(item.actions)}</b>
                <span className="mt-0.5 line-clamp-2 block text-[14.5px] leading-snug text-mut">{item.reason}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
