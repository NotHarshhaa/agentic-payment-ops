"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FILTER_ACTIONS, FILTER_STATUSES, filterHref, type FilterValues } from "@/lib/filters";
import { actionLabel, statusLabel } from "@/lib/format";

export function Filters({ values }: { values: FilterValues }) {
  const router = useRouter();
  const [query, setQuery] = useState(values.q ?? "");
  const [pending, startTransition] = useTransition();
  const go = (change: FilterValues) =>
    startTransition(() => router.push(filterHref({ ...values, q: query.trim() || undefined, ...change }), { scroll: false }));

  const field = "h-13 rounded-[16px] bg-white text-[15.5px] font-medium";
  return (
    <form
      className="flex flex-wrap gap-2.5"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        go({});
      }}
    >
      <label className="min-w-60 flex-1">
        <span className="sr-only">Search by transaction, idempotency key, processor reference or merchant</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Transaction, key, reference or merchant"
          maxLength={128}
          className={`${field} w-full px-5 placeholder:text-mut`}
        />
      </label>
      <Select label="Show" value={values.view ?? ""} onChange={(view) => go({ view })} className={field}>
        <option value="">All payments</option>
        <option value="attention">Needs a decision</option>
        <option value="settled">No action needed</option>
      </Select>
      <Select label="Action" value={values.action ?? ""} onChange={(action) => go({ action })} className={field}>
        <option value="">Any action</option>
        {FILTER_ACTIONS.map((action) => (
          <option key={action} value={action}>
            {actionLabel(action)}
          </option>
        ))}
      </Select>
      <Select label="Status" value={values.status ?? ""} onChange={(status) => go({ status })} className={field}>
        <option value="">Any status</option>
        {FILTER_STATUSES.map((status) => (
          <option key={status} value={status}>
            {statusLabel(status)}
          </option>
        ))}
      </Select>
      <button className="h-13 rounded-[16px] bg-ink px-6 text-[15.5px] font-[640] text-white transition-colors hover:bg-black">
        {pending ? "Searching…" : "Search"}
      </button>
    </form>
  );
}

function Select({
  label, value, onChange, className, children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={`${className} cursor-pointer border-r-14 border-transparent pl-4`}>
        {children}
      </select>
    </label>
  );
}
