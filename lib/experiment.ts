import { Redis } from "@upstash/redis"

/**
 * A single landing-page variant the router can send paid traffic to.
 */
export type Variant = {
  /** Human-friendly name shown in the dashboard. */
  label: string
  /** Absolute destination URL of the deployed project (e.g. https://landing-a.vercel.app). */
  url: string
  /** When false, this variant is "killed" and receives no traffic. */
  enabled: boolean
}

/**
 * The full experiment configuration. Stored in Redis so it can be changed
 * live (split ratio, kill switches) without a redeploy.
 */
export type ExperimentConfig = {
  /** Master on/off. When false, all traffic goes to variant A (control). */
  enabled: boolean
  /** Percent of NEW visitors sent to variant A (0-100). The rest go to B. */
  splitA: number
  a: Variant
  b: Variant
}

export const VARIANT_KEYS = ["a", "b"] as const
export type VariantKey = (typeof VARIANT_KEYS)[number]

const REDIS_KEY = "experiment:landing-ab"

/**
 * Defaults sourced from env vars so the app boots even before anything is
 * written to Redis. Set VARIANT_A_URL / VARIANT_B_URL in your project env.
 */
export function getDefaultConfig(): ExperimentConfig {
  return {
    enabled: true,
    splitA: 50,
    a: {
      label: "Variant A (control)",
      url: process.env.VARIANT_A_URL || "https://example.com",
      enabled: true,
    },
    b: {
      label: "Variant B (challenger)",
      url: process.env.VARIANT_B_URL || "https://example.org",
      enabled: true,
    },
  }
}

/**
 * Edge/server-safe Redis client built from the project's KV_* env vars.
 * Returns null when Redis isn't configured, so callers fall back to defaults.
 */
function getRedis(): Redis | null {
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_TOKEN
  if (!url || !token) return null
  return new Redis({ url, token })
}

function sanitize(input: Partial<ExperimentConfig> | null | undefined): ExperimentConfig {
  const defaults = getDefaultConfig()
  if (!input) return defaults
  const splitA = Math.max(0, Math.min(100, Math.round(Number(input.splitA ?? defaults.splitA))))
  return {
    enabled: typeof input.enabled === "boolean" ? input.enabled : defaults.enabled,
    splitA: Number.isFinite(splitA) ? splitA : defaults.splitA,
    a: { ...defaults.a, ...input.a },
    b: { ...defaults.b, ...input.b },
  }
}

/**
 * Reads the live experiment config from Redis, falling back to env defaults.
 * Safe to call from middleware (edge) and server components/actions.
 */
export async function getExperimentConfig(): Promise<ExperimentConfig> {
  const redis = getRedis()
  if (!redis) return getDefaultConfig()
  try {
    const stored = await redis.get<Partial<ExperimentConfig>>(REDIS_KEY)
    return sanitize(stored)
  } catch (error) {
    console.log("[v0] Failed to read experiment config from Redis:", (error as Error).message)
    return getDefaultConfig()
  }
}

/**
 * Persists a new experiment config to Redis. Used by the dashboard actions.
 */
export async function saveExperimentConfig(config: ExperimentConfig): Promise<ExperimentConfig> {
  const redis = getRedis()
  const clean = sanitize(config)
  if (!redis) {
    console.log("[v0] Redis not configured; config change will not persist.")
    return clean
  }
  await redis.set(REDIS_KEY, clean)
  return clean
}

export function isRedisConfigured(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
}

const STATS_KEY = "experiment:landing-ab:assignments"

/**
 * Records that a NEW visitor was assigned to a variant. Fire-and-forget from
 * middleware so it never blocks the redirect.
 */
export async function recordAssignment(variant: VariantKey): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  try {
    await redis.hincrby(STATS_KEY, variant, 1)
  } catch (error) {
    console.log("[v0] Failed to record assignment:", (error as Error).message)
  }
}

export type AssignmentStats = { a: number; b: number; total: number }

export async function getAssignmentStats(): Promise<AssignmentStats> {
  const redis = getRedis()
  if (!redis) return { a: 0, b: 0, total: 0 }
  try {
    const stored = await redis.hgetall<Record<string, number>>(STATS_KEY)
    const a = Number(stored?.a ?? 0)
    const b = Number(stored?.b ?? 0)
    return { a, b, total: a + b }
  } catch (error) {
    console.log("[v0] Failed to read assignment stats:", (error as Error).message)
    return { a: 0, b: 0, total: 0 }
  }
}

export async function resetAssignmentStats(): Promise<void> {
  const redis = getRedis()
  if (!redis) return
  try {
    await redis.del(STATS_KEY)
  } catch (error) {
    console.log("[v0] Failed to reset stats:", (error as Error).message)
  }
}
