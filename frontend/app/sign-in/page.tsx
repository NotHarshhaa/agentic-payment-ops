import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DemoAccounts } from "@/components/demo-accounts";
import { Ember } from "@/components/ember";
import { currentUser, get } from "@/lib/api";
import type { SignInOptions } from "@/lib/types";

export const metadata: Metadata = { title: "Sign in" };

const PROBLEMS: Record<string, string> = {
  "no-role": "You are signed in with your company, but nobody has given you access here yet. Ask your administrator for a role.",
  expired: "That sign-in took too long, or was started in another window. Try again.",
  refused: "Your company's sign-in was not accepted. Try again, and tell your administrator if it keeps happening.",
  unavailable: "Your company's sign-in page cannot be reached right now. Try again in a minute.",
};

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { next, problem } = await searchParams;
  // Anything but a path on this site is dropped. The API checks this again.
  const path = typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/";
  if (await currentUser()) redirect(path);
  const { sso, demo } = await get<SignInOptions>("/api/auth/options");
  const message = typeof problem === "string" && Object.hasOwn(PROBLEMS, problem) ? PROBLEMS[problem] : null;

  return (
    <section className="ember relative isolate grid min-h-svh items-center overflow-hidden">
      <Ember className="absolute inset-0 -z-10 size-full" />
      <div className="wrap grid items-center gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-14">
        <div>
          <h1 className="display text-[clamp(52px,8vw,112px)]">Sign in</h1>
          <p className="mt-6 max-w-[36ch] text-[19px] leading-[1.42] text-white/80">
            Agentic Payment Ops is for the people who look after payments. What you can do depends on your role.
          </p>
        </div>
        <div className="rounded-[34px] bg-white p-5 text-ink sm:p-7">
          {message && (
            <p role="alert" className="mb-5 rounded-[16px] bg-warning-tint px-4 py-3 text-[15.5px] leading-snug text-warning">
              {message}
            </p>
          )}
          {sso && (
            <>
              <h2 className="title text-[30px]">Use your work account</h2>
              <p className="mt-3 text-[17px] leading-[1.4] text-mut">Your company checks who you are. No password is entered here.</p>
              <a
                href={`/api/auth/sign-in?next=${encodeURIComponent(path)}`}
                className="mt-5 grid h-15 place-items-center rounded-field bg-ink text-[17.5px] font-[650] tracking-[-0.018em] text-white transition-colors hover:bg-black"
              >
                Continue with single sign-on
              </a>
            </>
          )}
          {demo.length > 0 && <DemoAccounts accounts={demo} next={path} />}
          {!sso && !demo.length && (
            <>
              <h2 className="title text-[30px]">Sign-in is not set up</h2>
              <p className="mt-3 text-[17px] leading-[1.4] text-mut">
                Nobody can get in until it is. Set <code className="label">OIDC_ISSUER</code> to use your company&apos;s sign-in, or{" "}
                <code className="label">DEMO_ACCOUNTS=true</code> for a demo on this computer, then restart the API.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
