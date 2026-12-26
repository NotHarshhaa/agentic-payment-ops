import type { Role } from "@/lib/types";

export const ROLES: Record<Role, { label: string; detail: string }> = {
  viewer: { label: "Viewer", detail: "See payments, incidents and the flow map" },
  operator: { label: "Operator", detail: "Also investigate and record decisions" },
  admin: { label: "Admin", detail: "Also import logs, load datasets and run evaluations" },
  auditor: { label: "Auditor", detail: "Read and export the audit log, and nothing else" },
};

export const roleNames = (roles: Role[]) => roles.map((role) => ROLES[role].label).join(", ");
