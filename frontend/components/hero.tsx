import Link from "next/link";

import { actionLabel, amounts, count, mainAction } from "@/lib/format";
import type { Action, Overview } from "@/lib/types";

import { Ember } from "./ember";
import { InvestigationCard } from "./investigation-card";

const TILES: Action[] = ["RECONCILE", "RETRY", "HOLD_FOR_VERIFICATION", "ESCALATE"];

export function Hero({ overview, exampleId, canInvestigate }: { overview: Overview; exampleId: string | null; canInvestigate: boolean }) {
  const byAction = new Map<Action, number>();
  for (const group of overview.action_groups) {
    const action = mainAction(group.actions);
    byAction.set(action, (byAction.get(action) ?? 0) + group.count);
  }

  return (
    <section className="ember relative isolate overflow-hidden">
      <Ember className="absolute inset-0 -z-10 size-full" />
      <div className="wrap grid min-h-svh items-center gap-10 pt-24 pb-12 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-14">
        <div>
          <h1 className="font-[680]" style={{ "--h": "clamp(38px, 5.6vw, 76px)" } as React.CSSProperties}>
            <span className="block leading-none tracking-[-0.05em]" style={{ fontSize: "var(--h)" }}>
              Agentic Payment{" "}
            </span>
            <span
              className="mt-[0.06em] -ml-[0.045em] block leading-[0.8] tracking-[-0.055em] text-hot"
              style={{ fontSize: "calc(var(--h) * 4.02)" }}
            >
              OPS
            </span>
          </h1>
          <p className="mt-9 max-w-[30ch] text-[19px] leading-[1.42] tracking-[-0.016em] text-white/80 sm:max-w-[44ch]">
            <b className="font-[640] text-white">
              {overview.attention_count.toLocaleString("en-IN")} of {count(overview.case_count, "payment")} need a decision
            </b>
            <br />
            {amounts(overview.amounts_at_risk)} is waiting on them. Every cause is backed by log evidence, and no retry is
            offered until it is proven safe.
          </p>
        </div>

        <div className="grid gap-3.5">
          <div className="rounded-[26px] bg-[#4a1d0b]/55 p-3 inset-ring inset-ring-white/12 backdrop-blur-xl backdrop-saturate-150">
            <p className="label flex items-center gap-2.5 px-2 pt-1 pb-3 uppercase">
              <span className="pulse size-2 rounded-full bg-hot" aria-hidden />
              What to do next
            </p>
            <ul className="grid grid-cols-4 gap-2">
              {TILES.map((action) => (
                <li key={action}>
                  <Link
                    href={`/transactions?action=${action}&view=attention`}
                    className="group block text-center"
                    aria-label={`${actionLabel(action)}: ${count(byAction.get(action) ?? 0, "payment")}`}
                  >
                    <span className="grid h-16 place-items-center rounded-[18px] bg-white text-[32px] leading-none font-[640] tracking-[-0.04em] text-ink transition-transform duration-300 ease-snap group-hover:-translate-y-1">
                      {byAction.get(action) ?? 0}
                    </span>
                    <span className="label mt-2 block text-[11px]">{actionLabel(action)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {canInvestigate && <InvestigationCard exampleId={exampleId} />}
          <p className="label px-2 text-white/75">Synthetic data only. Nothing here can move money.</p>
        </div>
      </div>
    </section>
  );
}
