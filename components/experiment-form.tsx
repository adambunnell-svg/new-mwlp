"use client"

import { useActionState, useState } from "react"
import { useFormStatus } from "react-dom"
import { saveConfigAction, type SaveState } from "@/app/dashboard/actions"
import type { ExperimentConfig } from "@/lib/experiment"

const initialState: SaveState = { ok: false, message: "" }

export function ExperimentForm({ config }: { config: ExperimentConfig }) {
  const [state, formAction] = useActionState(saveConfigAction, initialState)
  const [splitA, setSplitA] = useState(config.splitA)

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {/* Master toggle */}
      <section className="rounded-xl border border-border bg-card p-5">
        <ToggleRow
          name="enabled"
          defaultChecked={config.enabled}
          title="Experiment enabled"
          description="When off, 100% of traffic goes to Variant A (the control)."
        />
      </section>

      {/* Split slider */}
      <section className="rounded-xl border border-border bg-card p-5">
        <label htmlFor="splitA" className="text-sm font-medium text-card-foreground">
          Traffic split
        </label>
        <p className="text-xs text-muted-foreground">
          Percent of new visitors sent to Variant A. The rest go to Variant B.
        </p>
        <div className="mt-4 flex items-center gap-4">
          <span className="w-14 text-sm font-medium tabular-nums text-primary">A {splitA}%</span>
          <input
            id="splitA"
            name="splitA"
            type="range"
            min={0}
            max={100}
            step={5}
            value={splitA}
            onChange={(e) => setSplitA(Number(e.target.value))}
            className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-muted accent-primary"
          />
          <span className="w-14 text-right text-sm font-medium tabular-nums text-accent-foreground">
            B {100 - splitA}%
          </span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <VariantCard
          prefix="a"
          tone="primary"
          defaultLabel={config.a.label}
          defaultUrl={config.a.url}
          defaultEnabled={config.a.enabled}
        />
        <VariantCard
          prefix="b"
          tone="accent"
          defaultLabel={config.b.label}
          defaultUrl={config.b.url}
          defaultEnabled={config.b.enabled}
        />
      </div>

      <div className="flex items-center gap-4">
        <SubmitButton />
        {state.message && (
          <p
            role="status"
            className={`text-sm ${state.ok ? "text-success" : "text-destructive"}`}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  )
}

function VariantCard({
  prefix,
  tone,
  defaultLabel,
  defaultUrl,
  defaultEnabled,
}: {
  prefix: "a" | "b"
  tone: "primary" | "accent"
  defaultLabel: string
  defaultUrl: string
  defaultEnabled: boolean
}) {
  const dot = tone === "primary" ? "bg-primary" : "bg-accent"
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden />
        <span className="text-sm font-medium uppercase tracking-wide text-card-foreground">
          Variant {prefix}
        </span>
      </div>

      <Field
        label="Label"
        name={`${prefix}Label`}
        defaultValue={defaultLabel}
        placeholder="Friendly name"
      />
      <Field
        label="Destination URL"
        name={`${prefix}Url`}
        defaultValue={defaultUrl}
        placeholder="https://your-landing.vercel.app"
        type="url"
        mono
      />
      <ToggleRow
        name={`${prefix}Enabled`}
        defaultChecked={defaultEnabled}
        title="Receiving traffic"
        description="Turn off to kill this variant; its share is reassigned."
      />
    </section>
  )
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  type = "text",
  mono,
}: {
  label: string
  name: string
  defaultValue: string
  placeholder?: string
  type?: string
  mono?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className={`w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary ${
          mono ? "font-mono text-xs" : ""
        }`}
      />
    </div>
  )
}

function ToggleRow({
  name,
  defaultChecked,
  title,
  description,
}: {
  name: string
  defaultChecked: boolean
  title: string
  description: string
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-card-foreground">{title}</span>
        <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
      </span>
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-primary"
      />
    </label>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Saving..." : "Save changes"}
    </button>
  )
}
