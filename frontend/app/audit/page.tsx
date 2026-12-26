import type { Metadata } from "next";
import Link from "next/link";

import { get } from "@/lib/api";
import { actionSentence, count, dayAndTime, words, zoneLabel } from "@/lib/format";
import type { Action, AuditEntry, ReviewDecision } from "@/lib/types";

export const metadata: Metadata = { title: "Audit" };

const PAGE_SIZE = 40;

export default async function AuditPage({ searchParams }: PageProps<"/audit">) {
  const { before } = await searchParams;
  const cursor = typeof before === "string" && /^[1-9]\d*$/.test(before) ? before : undefined;
  const entries = await get<AuditEntry[]>("/api/audit", { before: cursor, limit: String(PAGE_SIZE) });
  const oldest = entries.at(-1);

  return (
    <div className="wrap pt-8 pb-24 sm:pt-12">
      <h1 className="display text-[clamp(48px,6.6vw,88px)]">Audit log</h1>
      <p className="mt-4 mb-7 text-[18px] text-mut">Every investigation, override and decision. Entries are only ever added.</p>
      {entries.length ? (
        <ol className="card px-6 py-2 sm:px-7">
          {entries.map((entry) => (
            <li key={entry.audit_id} className="grid gap-x-6 gap-y-0.5 border-b border-line py-4 last:border-0 md:grid-cols-[150px_minmax(0,1fr)_180px]">
              <span className="text-[14.5px] text-mut tabular-nums">
                {dayAndTime(entry.created_at)} {zoneLabel}
              </span>
              <span>
                <b className="text-[16px] font-[630] tracking-[-0.015em]">{words(entry.action)}</b>
                <span className="block text-[15px] leading-snug text-mut">{describe(entry)}</span>
              </span>
              <span className="text-[15px] md:text-right">
                {entry.case_id ? (
                  <Link href={`/transactions/${encodeURIComponent(entry.case_id)}`} className="font-[600] underline decoration-2 decoration-black/20 underline-offset-4 hover:decoration-hot">
                    {entry.case_id}
                  </Link>
                ) : (
                  <span className="text-mut">All payments</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="card p-7 text-mut">Nothing older than this.</p>
      )}
      {oldest && entries.length === PAGE_SIZE && (
        <Link href={`/audit?before=${oldest.audit_id}`} className="mt-6 inline-grid h-11 place-items-center rounded-[14px] bg-white px-5 text-[15.5px] font-[620] transition-colors hover:bg-[#ebe5da]">
          Older entries
        </Link>
      )}
    </div>
  );
}

const DECISIONS: Record<ReviewDecision, string> = {
  ACKNOWLEDGED: "agreed with the recommendation",
  ESCALATED: "escalated the case",
  DISPUTED: "disagreed with the recommendation",
};

function describe({ action, actor, detail }: AuditEntry): string {
  switch (action) {
    case "EVENTS_INGESTED":
      return `${count(Number(detail.count), "new event")} from ${detail.source === "api" ? "the API" : String(detail.source)}`;
    case "DATASET_LOADED":
      return `${count(Number(detail.count), "synthetic event")} generated from seed ${detail.seed}`;
    case "INVESTIGATION_COMPLETED":
      return `${words(String(detail.root_cause))}: ${actionSentence(detail.actions as Action[]).toLowerCase()}`;
    case "SAFETY_OVERRIDE":
      return `Proposed ${actionSentence(detail.proposed_actions as Action[]).toLowerCase()}, enforced ${actionSentence(detail.actions as Action[]).toLowerCase()}`;
    case "REVIEW_RECORDED":
      return `${actor} ${DECISIONS[detail.decision as ReviewDecision]}${detail.note ? `: ${detail.note}` : ""}`;
    default:
      return actor;
  }
}
