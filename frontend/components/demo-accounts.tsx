"use client";

import { useState } from "react";

import { message, send } from "@/lib/client";
import type { Role, User } from "@/lib/types";

import { ROLES } from "./roles";

/** One test account per role. The API offers these only on the computer it runs on. */
export function DemoAccounts({ accounts, next }: { accounts: User[]; next: string }) {
  const [busy, setBusy] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(role: Role) {
    setBusy(role);
    setError(null);
    try {
      await send("/auth/demo", { role });
      location.assign(next); // A new page, so the navigation is drawn for this person.
    } catch (problem) {
      setError(message(problem));
      setBusy(null);
    }
  }

  return (
    <>
      <h2 className="title text-[30px]">Choose a test account</h2>
      <p className="mt-3 text-[17px] leading-[1.4] text-mut">For a demo on this computer. There is no password.</p>
      <ul className="mt-5 grid gap-2">
        {accounts.flatMap(({ roles }) => roles).map((role) => (
          <li key={role}>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void choose(role)}
              className="w-full rounded-[18px] bg-soft px-5 py-3.5 text-left transition-colors enabled:hover:bg-[#e6e4ea] disabled:opacity-60"
            >
              <b className="block text-[17px] font-[640] tracking-[-0.02em]">{busy === role ? "Signing in…" : ROLES[role].label}</b>
              <span className="block text-[14.5px] leading-snug text-mut">{ROLES[role].detail}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-4 text-[15px] text-critical">{error}</p>}
    </>
  );
}
