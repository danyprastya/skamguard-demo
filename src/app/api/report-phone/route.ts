/**
 * Community phone report submission API endpoint — DEMO MODE.
 * Bypasses Firebase Admin auth verification and Firestore writes,
 * returning a simulated success response for portfolio demos.
 *
 * POST /api/report-phone
 *
 * @module app/api/report-phone/route
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isValidMalaysianPhone, normalizeToE164 } from '@/lib/validators/phone'

const ReportSchema = z.object({
  phoneNumber: z.string().min(1),
  scamType: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = ReportSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.message } },
        { status: 422 }
      )
    }

    const { phoneNumber } = parsed.data

    if (!isValidMalaysianPhone(phoneNumber)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_PHONE', message: 'Invalid Malaysian phone number.' } },
        { status: 400 }
      )
    }

    await new Promise((resolve) => setTimeout(resolve, 400))

    const normalized = normalizeToE164(phoneNumber)

    return NextResponse.json({
      success: true,
      data: {
        id: `demo-${normalized.replace(/\D/g, '')}`,
        totalReports: Math.floor(Math.random() * 24) + 3,
      },
    })
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'REPORT_FAILED', message: 'Failed to submit report. Please try again.' } },
      { status: 500 }
    )
  }
}
