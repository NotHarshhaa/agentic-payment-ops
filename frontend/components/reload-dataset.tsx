"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** Replaces every record with a fresh synthetic dataset, so it asks first. */
export function ReloadDataset() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [refreshing, startTransition] = useTransition();

  async function load() {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/synthetic/dataset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      setError(!response.ok);
      if (response.ok) {
        setAsking(false);
        startTransition(() => router.refresh());
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const button = "h-11 rounded-[14px] px-4 text-[15px] font-[620] transition-colors disabled:opacity-60";
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${button} bg-white hover:bg-[#ebe5da]`}>
        {refreshing ? "Refreshing…" : "Load fresh data"}
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Replace the dataset">
      <p className="mr-2 text-[15px]" role="status">
        {error ? "That did not work. Check that the API is running." : "This replaces all payments, investigations and reviews. The audit log is kept."}
      </p>
      <button type="button" onClick={load} disabled={busy} className={`${button} bg-ink text-white hover:bg-black`}>
        {busy ? "Loading…" : "Replace data"}
      </button>
      <button type="button" onClick={() => setAsking(false)} disabled={busy} className={`${button} bg-white hover:bg-[#ebe5da]`}>
        Cancel
      </button>
    </div>
  );
}
