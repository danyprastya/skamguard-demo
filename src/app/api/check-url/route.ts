/**
 * URL security check API endpoint — DEMO MODE.
 * Keeps input validation and SSRF protection, but replaces VirusTotal
 * with realistic mocked results + local bank phishing heuristics.
 *
 * POST /api/check-url
 *
 * @module app/api/check-url/route
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isValidUrl, normalizeUrl } from '@/lib/validators/url'
import { generateMockUrlCheck } from '@/lib/demo/mock-analyzer'
import { isPrivateUrl } from '@/lib/utils/rate-limit'

const CheckUrlSchema = z.object({
  url: z.string().min(1).max(2048),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = CheckUrlSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.message } },
        { status: 422 }
      )
    }

    const { url } = parsed.data

    if (!isValidUrl(url)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_URL', message: 'Please provide a valid URL.' } },
        { status: 400 }
      )
    }

    if (isPrivateUrl(url)) {
      return NextResponse.json(
        { success: false, error: { code: 'BLOCKED_URL', message: 'This URL cannot be checked.' } },
        { status: 400 }
      )
    }

    const normalizedUrl = normalizeUrl(url)

    if (isPrivateUrl(normalizedUrl)) {
      return NextResponse.json(
        { success: false, error: { code: 'BLOCKED_URL', message: 'This URL cannot be checked.' } },
        { status: 400 }
      )
    }

    // Small delay to preserve realistic UX feel
    await new Promise((resolve) => setTimeout(resolve, 600))

    const result = generateMockUrlCheck(normalizedUrl)

    return NextResponse.json({ success: true, data: result })
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'CHECK_FAILED', message: 'URL check failed. Please try again.' } },
      { status: 500 }
    )
  }
}
