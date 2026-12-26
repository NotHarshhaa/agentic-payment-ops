import Link from "next/link";

import { actionSentence, dayAndTime, merchant, money } from "@/lib/format";
import type { CaseSummary } from "@/lib/types";

import { StatusPill } from "./badges";
import { PriorityMark } from "./priority";

export function PaymentTable({ items }: { items: CaseSummary[] }) {
  return (
    <div className="card overflow-hidden">
      <ul>
        {items.map((item) => (
          <li key={item.case_id} className="border-b border-line last:border-0">
            <Link
              href={`/transactions/${encodeURIComponent(item.case_id)}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1.5 px-5 py-4 transition-colors hover:bg-[#faf8f4] sm:px-7 md:grid-cols-[92px_minmax(0,1.1fr)_minmax(0,0.75fr)_170px_minmax(0,1.5fr)]"
            >
              <span className="order-2 md:order-none">{item.needs_attention && <PriorityMark level={item.priority.level} />}</span>
              <span className="min-w-0">
                <b className="block text-[17px] leading-tight font-[640] tracking-[-0.02em]">{item.case_id}</b>
                <span className="mt-0.5 block truncate text-[14.5px] text-mut">
                  {merchant(item.merchant_id)}, {dayAndTime(item.first_event_at)}
                </span>
              </span>
              <span className="order-3 text-[17px] font-[560] tracking-[-0.015em] tabular-nums md:order-none md:text-right">
                {money(item.amount_minor, item.currency)}
              </span>
              <span className="order-4 md:order-none">
                <StatusPill status={item.status} />
              </span>
              <span className="order-5 col-span-2 min-w-0 md:order-none md:col-span-1">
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
