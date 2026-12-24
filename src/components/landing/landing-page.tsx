import Link from "next/link";
import { Logo } from "@/components/logo";
import {
  ArrowRight,
  Calendar,
  Command,
  Inbox,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Mail,
    title: "AI Email Assistant",
    description:
      "Summarize long threads, draft context-aware replies, and triage your inbox with smart labels.",
  },
  {
    icon: Calendar,
    title: "Smart Calendar Sync",
    description:
      "Create and update events in plain English, spot scheduling conflicts, and get daily briefings.",
  },
  {
    icon: Command,
    title: "Unified Command Bar",
    description:
      "Control both Gmail and Google Calendar from a single AI prompt without switching tabs.",
  },
  {
    icon: Zap,
    title: "Real-Time Sync",
    description:
      "Stay up to date with instant syncing across your Google account and workspace.",
  },
];

const steps = [
  {
    step: "01",
    title: "Connect Google",
    description:
      "Sign in and securely authorize Gmail and Google Calendar via OAuth.",
  },
  {
    step: "02",
    title: "Sync Your Workspace",
    description:
      "ChaiSonic indexes your recent threads, labels, and upcoming calendar events.",
  },
  {
    step: "03",
    title: "Ask & Act",
    description:
      "Summarize emails, draft replies, or schedule meetings in seconds.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <Logo width={32} height={23} className="text-primary" />
            <span className="text-lg tracking-tight">ChaiSonic</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-foreground">
              How it Works
            </a>
            <a href="#security" className="transition hover:text-foreground">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 md:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              AI Workspace for Gmail &amp; Google Calendar
            </div>

            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
              Your AI command center for{" "}
              <span className="text-primary">mail &amp; calendar</span>
            </h1>

            <p className="mt-6 text-base text-muted-foreground sm:text-lg">
              ChaiSonic connects to your Gmail and Google Calendar so you can
              triage threads, draft replies, and manage your schedule from one
              fast, AI-native workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-sm transition hover:opacity-90"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-6 py-3 text-sm font-medium transition hover:bg-muted"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Workspace Preview Card */}
          <div className="mx-auto mt-16 max-w-4xl rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Inbox className="h-4 w-4 text-primary" />
                <span>ChaiSonic Assistant</span>
              </div>
              <span className="rounded-md bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                Gmail + Calendar Connected
              </span>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-background p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Prompt
                </p>
                <p className="mt-2 text-sm">
                  &ldquo;Summarize unread emails from today and schedule a
                  30-min sync with Alex tomorrow at 2 PM.&rdquo;
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/40 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Action
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  ✓ Summarized 4 priority threads
                  <br />✓ Created &ldquo;Sync with Alex&rdquo; on Google
                  Calendar for tomorrow, 2:00 PM
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="border-t border-border/60 bg-muted/20 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything you need to move faster
              </h2>
              <p className="mt-3 text-muted-foreground">
                Built to cut through inbox noise and keep your calendar
                effortless.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-border bg-card p-6 transition hover:border-primary/40"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section id="how-it-works" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Up and running in minutes
              </h2>
              <p className="mt-3 text-muted-foreground">
                Connect your Google account and let ChaiSonic handle the busywork.
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {steps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-border bg-card p-6"
                >
                  <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                    Step {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security */}
        <section
          id="security"
          className="border-t border-border/60 bg-muted/20 py-16"
        >
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 text-center sm:px-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Your data stays under your control
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              ChaiSonic connects via standard Google OAuth and stores tokens
              with envelope encryption. You can revoke access anytime from your
              Google Account settings.
            </p>
            <div className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              OAuth 2.0 • Encrypted Token Storage
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Logo width={24} height={17} className="text-primary" />
            ChaiSonic
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-foreground">
              Sign In
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Get Started
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
          </div>
          <p>© {new Date().getFullYear()} ChaiSonic. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
