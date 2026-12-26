import "server-only";

import { notFound } from "next/navigation";

export const BACKEND_URL = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

/** Read from the API during server rendering. A missing record shows the 404 page. */
export async function get<T>(path: string, params: Record<string, string | undefined> = {}): Promise<T> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const response = await fetch(`${BACKEND_URL}${path}${query.size ? `?${query}` : ""}`, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`);
  return response.json() as Promise<T>;
}
