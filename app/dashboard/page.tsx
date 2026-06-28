import { ExperimentForm } from "@/components/experiment-form"
import { SplitStats } from "@/components/split-stats"
import { getExperimentConfig, getAssignmentStats, isRedisConfigured } from "@/lib/experiment"
import { resetStatsAction } from "./actions"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const [config, stats] = await Promise.all([getExperimentConfig(), getAssignmentStats()])
  const redisOn = isRedisConfigured()

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-5 py-10 md:py-14">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">A/B Router control panel</h1>
          <span
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              config.enabled
                ? "bg-accent/15 text-accent-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${config.enabled ? "bg-success" : "bg-muted-foreground"}`}
              aria-hidden
            />
            {config.enabled ? "Experiment live" : "Paused (control only)"}
          </span>
        </div>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          Point your Meta ad destination URLs at this domain. New visitors are split between your
          two landing projects, stay sticky via cookie, and carry their{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">fbclid</code> and UTM
          params through to the destination.
        </p>
      </header>

      {!redisOn && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm leading-relaxed text-foreground">
          <strong className="font-medium">Redis not connected.</strong> Changes here won&apos;t
          persist and the router uses env defaults. Connect Upstash Redis (or set{" "}
          <code className="font-mono text-xs">KV_REST_API_URL</code> /{" "}
          <code className="font-mono text-xs">KV_REST_API_TOKEN</code>) to enable live control.
        </div>
      )}

      <SplitStats stats={stats} splitA={config.splitA} resetAction={resetStatsAction} />

      <ExperimentForm config={config} />
    </main>
  )
}
