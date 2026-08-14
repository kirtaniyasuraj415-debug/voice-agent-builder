import Link from "next/link";
import { ArrowRight, Bot, CalendarCheck2, Headset, Mic, Phone, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Bot,
    title: "Template-first agents",
    description: "Receptionist, sales, support and booking agents ready in one click, fully customizable.",
  },
  {
    icon: Mic,
    title: "Natural voice",
    description: "Realtime speech from the NVIDIA NIM stack, tuned for the lowest possible latency.",
  },
  {
    icon: Phone,
    title: "Real telephony",
    description: "Connect Twilio or SIP numbers so your agents answer the phone like people do.",
  },
  {
    icon: CalendarCheck2,
    title: "Actions, not just talk",
    description: "Book appointments, capture leads and call your own APIs mid-conversation.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-6 lg:px-10">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Mic className="size-5" />
          </span>
          <span className="font-heading text-lg font-semibold">Voice Agent Builder</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" render={<Link href="/login" />}>
            Sign in
          </Button>
          <Button render={<Link href="/signup" />}>
            Get started
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden px-6 py-20 text-center lg:py-28">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            aria-hidden
            style={{
              background:
                "radial-gradient(70rem 35rem at 50% -20%, oklch(0.63 0.16 262 / 0.16), transparent 60%)",
            }}
          />
          <div className="mx-auto max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Rocket className="size-3.5 text-primary" />
              Real-time AI voice agents
            </span>
            <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
              Your business phone,
              <br className="hidden sm:block" /> answered by AI.
            </h1>
            <p className="mx-auto max-w-xl text-base text-muted-foreground sm:text-lg">
              Build, configure and deploy voice agents that answer calls, qualify leads, book
              appointments and support customers — in minutes, not months.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" render={<Link href="/signup" />}>
                Start building <ArrowRight className="size-4" />
              </Button>
              <Button variant="outline" size="lg" render={<Link href="/login" />}>
                Sign in
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border bg-card p-5"
              >
                <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="size-5" />
                </span>
                <h2 className="mt-4 font-medium">{feature.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-2xl border bg-card p-8 text-center">
            <Headset className="mx-auto size-8 text-primary" />
            <h2 className="mt-4 font-heading text-2xl font-semibold">What will your agent handle first?</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Start with a template — receptionist, sales, lead qualification, appointment
              booking or support.
            </p>
            <Button size="lg" className="mt-6" render={<Link href="/signup" />}>
              Create your first agent <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-6 py-6 text-center text-xs text-muted-foreground">
        Voice Agent Builder
      </footer>
    </div>
  );
}
