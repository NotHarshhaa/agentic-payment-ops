import "@fontsource-variable/host-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

import { MotionConfig } from "motion/react";
import type { Metadata, Viewport } from "next";

import { LiveProvider } from "@/components/live";
import { Nav } from "@/components/nav";
import { BACKEND_URL } from "@/lib/api";
import type { Health } from "@/lib/types";

export const metadata: Metadata = {
  title: { default: "Agentic Payment Ops", template: "%s · Agentic Payment Ops" },
  description: "Investigates payment failures and recommends recovery actions that are proven safe.",
};

export const viewport: Viewport = { themeColor: "#140c0a" };

async function reasoning(): Promise<Health["reasoning"]> {
  try {
    const response = await fetch(`${BACKEND_URL}/health`, { cache: "no-store" });
    return ((await response.json()) as Health).reasoning;
  } catch {
    return { ok: true, detail: "rules" }; // The page itself reports that the API is down.
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MotionConfig reducedMotion="user">
          <LiveProvider>
            <Nav reasoning={await reasoning()} />
            <main>{children}</main>
          </LiveProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
