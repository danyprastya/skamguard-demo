/**
 * Phone number check API endpoint — DEMO MODE.
 * Checks local scammer-phones.json first, then returns a realistic mock
 * result without querying Firebase Firestore.
 *
 * POST /api/check-phone
 *
 * @module app/api/check-phone/route
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isValidMalaysianPhone } from '@/lib/validators/phone'
import { generateMockPhoneCheck } from '@/lib/demo/mock-analyzer'
import { sanitizePhone } from '@/lib/utils/sanitize'

const CheckPhoneSchema = z.object({
  phone: z.string().min(1).max(20),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = CheckPhoneSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.message } },
        { status: 422 }
      )
    }

    const phone = sanitizePhone(parsed.data.phone)

    if (!isValidMalaysianPhone(phone)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_PHONE', message: 'Invalid phone number. Use Malaysian format (01X-XXXXXXX).' } },
        { status: 400 }
      )
    }

    // Small delay to preserve realistic UX feel
    await new Promise((resolve) => setTimeout(resolve, 500))

    const result = generateMockPhoneCheck(phone)

    return NextResponse.json({ success: true, data: result })
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'CHECK_FAILED', message: 'Phone check failed. Please try again.' } },
      { status: 500 }
    )
  }
}
