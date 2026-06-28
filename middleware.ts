import { NextResponse, type NextRequest } from "next/server"
import {
  getExperimentConfig,
  recordAssignment,
  type ExperimentConfig,
  type VariantKey,
} from "@/lib/experiment"

const COOKIE_NAME = "ab-variant"
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

/**
 * Decide which variant a NEW visitor should get, honoring kill switches and
 * the master enable flag.
 */
function pickVariant(config: ExperimentConfig): VariantKey {
  const aOn = config.a.enabled
  const bOn = config.b.enabled

  // Master off, or B killed -> everyone gets the control (A).
  if (!config.enabled || !bOn) return "a"
  // A killed -> everyone gets B.
  if (!aOn) return "b"

  return Math.random() * 100 < config.splitA ? "a" : "b"
}

/**
 * Build the destination URL for a variant, forwarding the incoming query
 * params (fbclid, utm_*, etc. from Meta) and tagging the variant with ?v=.
 */
function buildDestination(config: ExperimentConfig, variant: VariantKey, incoming: URL): string {
  const target = new URL(config[variant].url)

  // Forward every param Meta attached to the ad click so attribution survives.
  incoming.searchParams.forEach((value, key) => {
    if (key === "v") return
    target.searchParams.set(key, value)
  })
  target.searchParams.set("v", variant)

  return target.toString()
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl
  const config = await getExperimentConfig()

  const existing = request.cookies.get(COOKIE_NAME)?.value as VariantKey | undefined
  const isValidExisting = existing === "a" || existing === "b"

  // Returning visitor with a still-enabled variant -> keep them sticky.
  let variant: VariantKey
  let isNewAssignment = false
  if (isValidExisting && config[existing].enabled) {
    variant = existing
  } else {
    variant = pickVariant(config)
    isNewAssignment = true
  }

  const destination = buildDestination(config, variant, url)
  const response = NextResponse.redirect(destination, 302)

  // Persist the sticky assignment.
  response.cookies.set(COOKIE_NAME, variant, {
    maxAge: COOKIE_MAX_AGE,
    httpOnly: false,
    sameSite: "lax",
    path: "/",
  })

  if (isNewAssignment) {
    // Fire-and-forget; don't block the redirect on the counter write.
    recordAssignment(variant).catch(() => {})
  }

  return response
}

export const config = {
  /**
   * Run on the ad entry path only. Excludes the control dashboard, API routes,
   * Next internals and static assets so they render normally.
   */
  matcher: ["/((?!dashboard|api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
