import type { User } from "@/lib/types";

/** Every page, in the order the navigation shows them, and what a person needs to open it. */
export const PAGES = [
  { href: "/", label: "Overview", detail: "What is wrong right now", needs: "view", main: true },
  { href: "/flow", label: "Flow", detail: "Watch payments move, and see where they stop", needs: "view", main: true },
  { href: "/transactions", label: "Payments", detail: "Every payment, with filters", needs: "view", main: true },
  { href: "/incidents", label: "Incidents", detail: "Shared failures and single ones", needs: "view", main: true },
  { href: "/simulator", label: "Simulator", detail: "Try to talk the safety engine into a retry", needs: "view", main: true },
  { href: "/evaluation", label: "Evaluation", detail: "Accuracy, attacks and what they achieved", needs: "view", main: true },
  { href: "/audit", label: "Audit", detail: "Every investigation, override and decision", needs: "audit", main: true },
  { href: "/import", label: "Import logs", detail: "Paste or upload raw log records", needs: "manage", main: false },
] as const;

export const pagesFor = (user: User | null) => PAGES.filter((page) => user?.permissions.includes(page.needs));
