import Link from "next/link";

import { ToneIcon } from "@/components/badges";
import { Hero } from "@/components/hero";
import { IncidentCard } from "@/components/incident-card";
import { PaymentTable } from "@/components/payment-table";
import { ReloadDataset } from "@/components/reload-dataset";
import { Section } from "@/components/section";
import { VolumeChart } from "@/components/volume-chart";
import { get } from "@/lib/api";
import { clock, count, zoneLabel } from "@/lib/format";
import type { Batch, CasePage, Overview } from "@/lib/types";

const EXAMPLE_ID = "TXN-500000";

export default async function OverviewPage() {
  const [overview, latest, example] = await Promise.all([
    get<Overview>("/api/overview"),
    get<CasePage>("/api/transactions", { needs_attention: "true", limit: "6" }),
    get<CasePage>("/api/transactions", { q: EXAMPLE_ID, limit: "1" }),
  ]);
  const incidents = overview.incidents.toSorted((a, b) => b.case_ids.length - a.case_ids.length);
  const hours = (overview.volume.length * overview.bucket_minutes) / 60;

  return (
    <>
      <Hero overview={overview} exampleId={example.total ? EXAMPLE_ID : null} />
      <div className="wrap pb-24">
        <Section title="Incidents" note="Payments that failed together, for one shared reason">
          {incidents.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {incidents.map((incident, index) => (
                <IncidentCard key={incident.incident_id} incident={incident} large={index === 0 || index === 3} />
              ))}
            </div>
          ) : (
            <p className="card p-7 text-mut">No shared failures. Every problem payment failed for its own reason.</p>
          )}
        </Section>

        <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <Section title="Payment volume" note={`${hours} hours to the latest payment, ${zoneLabel}`}>
            <div className="card p-6 sm:p-7">
              <VolumeChart buckets={overview.volume} minutes={overview.bucket_minutes} />
            </div>
          </Section>
          <Section title="Batches">
            <ul>
              {overview.batches.map((batch) => (
                <BatchRow key={batch.batch_id} batch={batch} />
              ))}
            </ul>
          </Section>
        </div>

        <Section
          title="Waiting for a decision"
          note={
            <Link href="/transactions?view=attention" className="font-[600] text-ink underline decoration-2 decoration-black/20 underline-offset-4 hover:decoration-hot">
              See all {overview.attention_count}
            </Link>
          }
        >
          {latest.items.length ? (
            <PaymentTable items={latest.items} />
          ) : (
            <p className="card p-7 text-mut">Nothing is waiting. Every payment completed or is still within its time limits.</p>
          )}
        </Section>

        <footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-[15px] text-mut">
          <p>{count(overview.event_count, "synthetic event")}. No real payments are involved.</p>
          <ReloadDataset />
        </footer>
      </div>
    </>
  );
}

function BatchRow({ batch }: { batch: Batch }) {
  const healthy = batch.total - batch.attention;
  return (
    <li className="border-b border-line last:border-0">
      <Link href={`/transactions?batch=${batch.batch_id}`} className="group grid grid-cols-[1fr_auto] items-center gap-4 py-3.5">
        <span>
          <b className="block text-[17px] leading-tight font-[630] tracking-[-0.022em] group-hover:underline">{batch.batch_id}</b>
          <span className="mt-0.5 block text-[14.5px] text-mut">
            {clock(batch.started_at)}, {batch.outcome.charAt(0).toLowerCase() + batch.outcome.slice(1)}
          </span>
        </span>
        <span className={`flex items-center gap-1.5 text-[14.5px] font-[600] ${batch.attention ? "text-critical" : "text-good"}`}>
          <ToneIcon tone={batch.attention ? "critical" : "good"} />
          {batch.attention ? `${batch.attention} to fix` : `${healthy} fine`}
        </span>
      </Link>
    </li>
  );
}
