/** Every page, in the order the navigation shows them. */
export const PAGES = [
  { href: "/", label: "Overview", detail: "What is wrong right now", main: true },
  { href: "/flow", label: "Flow", detail: "Watch payments move, and see where they stop", main: true },
  { href: "/transactions", label: "Payments", detail: "Every payment, with filters", main: true },
  { href: "/incidents", label: "Incidents", detail: "Shared failures and single ones", main: true },
  { href: "/simulator", label: "Simulator", detail: "Try to talk the safety engine into a retry", main: true },
  { href: "/evaluation", label: "Evaluation", detail: "Accuracy, attacks and what they achieved", main: true },
  { href: "/audit", label: "Audit", detail: "Every investigation, override and decision", main: true },
  { href: "/import", label: "Import logs", detail: "Paste or upload raw log records", main: false },
] as const;
