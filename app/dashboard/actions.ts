"use server"

import { revalidatePath } from "next/cache"
import {
  getExperimentConfig,
  saveExperimentConfig,
  resetAssignmentStats,
  type ExperimentConfig,
} from "@/lib/experiment"

export type SaveState = { ok: boolean; message: string }

export async function saveConfigAction(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const current = await getExperimentConfig()

  const splitA = Number(formData.get("splitA"))
  const aUrl = String(formData.get("aUrl") ?? "").trim()
  const bUrl = String(formData.get("bUrl") ?? "").trim()

  // Basic URL validation so we never redirect ad traffic to a broken target.
  for (const [name, value] of [
    ["Variant A URL", aUrl],
    ["Variant B URL", bUrl],
  ] as const) {
    try {
      // eslint-disable-next-line no-new
      new URL(value)
    } catch {
      return { ok: false, message: `${name} is not a valid URL.` }
    }
  }

  const next: ExperimentConfig = {
    enabled: formData.get("enabled") === "on",
    splitA: Number.isFinite(splitA) ? splitA : current.splitA,
    a: {
      label: String(formData.get("aLabel") ?? current.a.label).trim() || current.a.label,
      url: aUrl,
      enabled: formData.get("aEnabled") === "on",
    },
    b: {
      label: String(formData.get("bLabel") ?? current.b.label).trim() || current.b.label,
      url: bUrl,
      enabled: formData.get("bEnabled") === "on",
    },
  }

  await saveExperimentConfig(next)
  revalidatePath("/dashboard")
  return { ok: true, message: "Saved. Changes are live immediately." }
}

export async function resetStatsAction(): Promise<void> {
  await resetAssignmentStats()
  revalidatePath("/dashboard")
}
