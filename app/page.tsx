import Link from "next/link"

/**
 * In normal operation the middleware intercepts "/" and redirects ad traffic
 * to a variant, so this page only renders if the experiment is fully disabled
 * or middleware is bypassed. It points operators to the control panel.
 */
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          Edge A/B Router
        </span>
        <h1 className="text-balance text-3xl font-semibold tracking-tight">
          Meta landing page traffic splitter
        </h1>
        <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
          Paid traffic that hits this domain is split between your two landing projects and
          redirected with sticky assignment. Manage the split from the control panel.
        </p>
      </div>
      <Link
        href="/dashboard"
        className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        Open control panel
      </Link>
    </main>
  )
}
