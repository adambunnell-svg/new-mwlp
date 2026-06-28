import type { AssignmentStats } from "@/lib/experiment"

function pct(part: number, total: number) {
  if (total === 0) return 0
  return Math.round((part / total) * 100)
}

export function SplitStats({
  stats,
  splitA,
  resetAction,
}: {
  stats: AssignmentStats
  splitA: number
  resetAction: () => Promise<void>
}) {
  const aPct = pct(stats.a, stats.total)
  const bPct = stats.total === 0 ? 0 : 100 - aPct

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium text-card-foreground">Live assignments</h2>
          <p className="text-xs text-muted-foreground">
            New-visitor splits recorded by the router · target {splitA}/{100 - splitA}
          </p>
        </div>
        <form action={resetAction}>
          <button
            type="submit"
            className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
          >
            Reset
          </button>
        </form>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Variant A" value={stats.a} share={aPct} tone="primary" />
        <Stat label="Variant B" value={stats.b} share={bPct} tone="accent" />
        <Stat label="Total" value={stats.total} tone="muted" />
      </div>

      {stats.total > 0 && (
        <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full bg-primary" style={{ width: `${aPct}%` }} />
          <div className="h-full bg-accent" style={{ width: `${bPct}%` }} />
        </div>
      )}
    </section>
  )
}

function Stat({
  label,
  value,
  share,
  tone,
}: {
  label: string
  value: number
  share?: number
  tone: "primary" | "accent" | "muted"
}) {
  const dot =
    tone === "primary" ? "bg-primary" : tone === "accent" ? "bg-accent" : "bg-muted-foreground"
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">
          {value.toLocaleString()}
        </span>
        {typeof share === "number" && (
          <span className="text-xs font-medium text-muted-foreground tabular-nums">{share}%</span>
        )}
      </div>
    </div>
  )
}
