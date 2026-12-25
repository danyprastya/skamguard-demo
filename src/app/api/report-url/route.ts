/**
 * Community URL report submission API endpoint — DEMO MODE.
 * Bypasses Firebase Admin auth verification and Firestore writes,
 * returning a simulated success response for portfolio demos.
 *
 * POST /api/report-url
 *
 * @module app/api/report-url/route
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isValidUrl } from '@/lib/validators/url'
import { isPrivateUrl } from '@/lib/utils/rate-limit'
import { sanitizeUrl } from '@/lib/utils/sanitize'
import crypto from 'crypto'

const ReportSchema = z.object({
  url: z.string().min(1).max(2048),
  scamType: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = ReportSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.issues[0].message } },
        { status: 422 }
      )
    }

    const sanitizedUrl = sanitizeUrl(parsed.data.url)

    if (!isValidUrl(sanitizedUrl)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_URL', message: 'Please provide a valid URL.' } },
        { status: 400 }
      )
    }

    if (isPrivateUrl(sanitizedUrl)) {
      return NextResponse.json(
        { success: false, error: { code: 'BLOCKED_URL', message: 'This URL cannot be reported.' } },
        { status: 400 }
      )
    }

    await new Promise((resolve) => setTimeout(resolve, 400))

    const urlHash = crypto.createHash('sha256').update(sanitizedUrl).digest('hex')

    return NextResponse.json({
      success: true,
      data: {
        id: `demo-${urlHash.slice(0, 12)}`,
        totalReports: Math.floor(Math.random() * 18) + 2,
      },
    })
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'REPORT_FAILED', message: 'Failed to submit report. Please try again.' } },
      { status: 500 }
    )
  }
}
