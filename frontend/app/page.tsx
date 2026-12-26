import { redirect } from "next/navigation";

import { BatchHealth } from "@/components/batch-health";
import { Clusters } from "@/components/clusters";
import { Counters } from "@/components/counters";
import { Hero } from "@/components/hero";
import { LiveScenarios } from "@/components/live-scenarios";
import { PaymentFlow } from "@/components/payment-flow";
import { PaymentTable } from "@/components/payment-table";
import { LoadDataset } from "@/components/load-dataset";
import { Section } from "@/components/section";
import { TextLink } from "@/components/text-link";
import { VolumeChart } from "@/components/volume-chart";
import { allow, currentUser, get } from "@/lib/api";
import { count, zoneLabel } from "@/lib/format";
import type { CasePage, Flow, Overview } from "@/lib/types";

/** The same story in each dataset: a timeout, an acceptance downstream, and no ledger entry. */
const EXAMPLES = ["TXN-500000", "TXN-1001"];

export default async function OverviewPage() {
  if ((await currentUser())?.permissions.join() === "audit") redirect("/audit"); // All that an auditor has.
  const { permissions } = await allow("view");
  const canManage = permissions.includes("manage");
  const [overview, flow, urgent, ...examples] = await Promise.all([
    get<Overview>("/api/overview"),
    get<Flow>("/api/flow"),
    get<CasePage>("/api/transactions", { needs_attention: "true", order: "priority", limit: "6" }),
    ...EXAMPLES.map((q) => get<CasePage>("/api/transactions", { q, limit: "1" })),
  ]);
  const exampleId = EXAMPLES.find((_, index) => examples[index]?.total) ?? null;
  const hours = (overview.volume.length * overview.bucket_minutes) / 60;

  return (
    <>
      <Hero overview={overview} exampleId={exampleId} canInvestigate={permissions.includes("decide")} />
      <div className="wrap pt-10 pb-24">
        <Counters counters={overview.counters} />

        <Section title="Where the money goes" note={<TextLink href="/flow">Replay the day</TextLink>}>
          <PaymentFlow flow={flow} incidents={overview.incidents} compact />
        </Section>

        <Section
          title="Look at these first"
          note={<TextLink href="/transactions?view=attention&order=priority">See all {overview.attention_count}</TextLink>}
        >
          {urgent.items.length ? (
            <PaymentTable items={urgent.items} />
          ) : (
            <p className="card p-7 text-mut">Nothing is waiting. Every payment completed or is still within its time limits.</p>
          )}
        </Section>

        <Section title="What is failing" note="Shared incidents first, then payments that failed alone">
          <Clusters incidents={overview.incidents} clusters={overview.clusters} />
        </Section>

        <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <Section title="Payment volume" note={`${hours} hours to the latest payment, ${zoneLabel}`}>
            <div className="card p-6 sm:p-7">
              <VolumeChart buckets={overview.volume} minutes={overview.bucket_minutes} />
            </div>
          </Section>
          <Section title="Batches">
            <BatchHealth batches={overview.batches} />
          </Section>
        </div>

        {canManage && (
          <Section title="Watch it happen" note="Plays about 20 seconds of synthetic logs in real time">
            <LiveScenarios />
          </Section>
        )}

        <footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-[15px] text-mut">
          <p>
            {count(overview.event_count, "synthetic event")}. No real payments are involved. {canManage && <TextLink href="/import">Import logs</TextLink>}
          </p>
          {canManage && <LoadDataset />}
        </footer>
      </div>
    </>
  );
}
