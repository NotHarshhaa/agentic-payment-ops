"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { actionSentence, dayAndTime, words, zoneLabel } from "@/lib/format";
import type { AgentStep, Investigation } from "@/lib/types";

import { Progress } from "./progress";
import { useInvestigation, type Run } from "./use-investigation";

/** Runs the agents for one case, and shows the latest saved result. */
export function CaseInvestigation({ caseId, latest }: { caseId: string; latest: Investigation | null }) {
  const router = useRouter();
  const { run, start } = useInvestigation(useCallback(() => router.refresh(), [router]));
  const busy = run.phase === "running";
  const result = run.phase === "done" ? run.result : busy ? null : latest;
  const steps = busy || run.phase === "failed" ? run.steps : (result?.steps ?? []);
  const progress: Run =
    run.phase === "idle" && latest ? { phase: "done", caseId, steps: latest.steps, result: latest } : run;

  return (
    <section className="card p-6 sm:p-7" aria-labelledby="investigation">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="investigation" className="title text-[27px]">
          Investigation
        </h2>
        <button
          type="button"
          onClick={() => void start(caseId)}
          disabled={busy}
          className="h-12 rounded-[16px] bg-ink px-6 text-[15.5px] font-[640] text-white transition-colors enabled:hover:bg-black disabled:bg-soft disabled:text-mut"
        >
          {busy ? "Investigating…" : result ? "Run again" : "Investigate"}
        </button>
      </div>
      <div className="mt-5">
        <Progress run={progress} />
      </div>

      {run.phase === "failed" && <p className="mt-5 text-[16.5px] text-critical">{run.message}</p>}
      {!result && !steps.length && run.phase === "idle" && (
        <p className="mt-5 max-w-[60ch] text-[16.5px] text-mut">
          The safety verdict is already worked out. Investigate to get the root cause and the next steps, with the events
          that support them.
        </p>
      )}
      {result && <RootCause result={result} />}
      {steps.length > 0 && <Steps steps={steps} live={busy} />}
    </section>
  );
}

function RootCause({ result }: { result: Investigation }) {
  const { root_cause: cause, recommendation } = result;
  return (
    <div className="mt-6">
      <h3 className="text-[21px] leading-tight font-[650] tracking-[-0.03em]">{words(cause.code)}</h3>
      <p className="mt-2 max-w-[62ch] text-[17px] leading-[1.45]">{cause.summary}</p>
      <p className="mt-2 text-[14.5px] text-mut">
        {words(cause.confidence)} confidence. {cause.scope === "infrastructure" ? "Shared infrastructure problem" : "Specific to this payment"}.
        Explained by {cause.source === "gemini" ? "Gemini" : "rules"}, {dayAndTime(result.started_at)} {zoneLabel}.
        {cause.rule_code && ` The rules pointed to ${words(cause.rule_code).toLowerCase()} instead.`}
      </p>
      {recommendation.overridden && (
        <p className="mt-4 rounded-[16px] bg-warning-tint px-4 py-3 text-[15px] text-warning">
          The recovery agent proposed “{actionSentence(recommendation.proposed_actions)}”. The safety engine replaced it with “
          {actionSentence(recommendation.actions)}”.
        </p>
      )}
      <h4 className="mt-6 text-[16px] font-[640]">Next steps</h4>
      <ol className="mt-2 max-w-[62ch] list-decimal space-y-1.5 pl-5 text-[16px] leading-[1.45] marker:text-mut">
        {recommendation.next_steps.map((step) => (
          <li key={step} className="pl-1">
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Steps({ steps, live }: { steps: AgentStep[]; live: boolean }) {
  const list = (
    <ol className="space-y-3.5">
      {steps.map((step) => (
        <motion.li
          key={step.agent}
          initial={live ? { opacity: 0, x: 18 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
          className="grid gap-x-5 sm:grid-cols-[150px_minmax(0,1fr)_auto]"
        >
          <b className="text-[15px] font-[630]">{step.label}</b>
          <span className="text-[15px] leading-[1.4] text-mut">{step.summary}</span>
          <span className="label hidden text-mut sm:block">{step.duration_ms < 1 ? "<1" : Math.round(step.duration_ms)} ms</span>
        </motion.li>
      ))}
    </ol>
  );
  if (live) return <div className="mt-6">{list}</div>;
  return (
    <details className="mt-6">
      <summary className="w-fit text-[15px] font-[600] text-mut hover:text-ink">What each agent found</summary>
      <div className="mt-4">{list}</div>
    </details>
  );
}
