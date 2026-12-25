/**
 * Main analysis API endpoint — DEMO MODE (SSE streaming).
 * Preserves the exact SSE step pipeline and RiskReport schema while
 * bypassing paid external APIs (Gemini / Vertex AI, VirusTotal, Firebase).
 *
 * POST /api/analyze
 *
 * Event format:
 *   data: {"step":"extracting"}
 *   data: {"step":"checking_tools"}
 *   data: {"step":"analyzing"}
 *   data: {"step":"scoring"}
 *   data: {"step":"complete","success":true,"data":{...RiskReport}}
 *
 * @module app/api/analyze/route
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { generateMockRiskReport } from '@/lib/demo/mock-analyzer'
import { sanitizeBase64, sanitizeText, sanitizePhone } from '@/lib/utils/sanitize'

const MAX_BODY_SIZE = 12 * 1024 * 1024

const RequestSchema = z.object({
  image: z.string().optional(),
  text: z.string().max(5000).optional(),
  phoneNumber: z.string().max(20).optional(),
  language: z.enum(['BM', 'EN']).default('BM'),
})

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function POST(request: NextRequest) {
  // 1. Read body with size guard
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  const reader = request.body!.getReader()
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    totalBytes += value.byteLength
    if (totalBytes > MAX_BODY_SIZE) {
      return NextResponse.json(
        { success: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 12MB limit.' } },
        { status: 413 }
      )
    }
    chunks.push(value)
  }

  let body: unknown
  try {
    const bodyText = new TextDecoder().decode(Buffer.concat(chunks))
    body = JSON.parse(bodyText)
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Malformed request body' } },
      { status: 400 }
    )
  }

  const parsed = RequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.message } },
      { status: 422 }
    )
  }

  const { image, text, phoneNumber, language } = parsed.data

  if (!image && !text && !phoneNumber) {
    return NextResponse.json(
      { success: false, error: { code: 'EMPTY_INPUT', message: 'Provide image, text, or phone number' } },
      { status: 400 }
    )
  }

  const sanitizedImage = image ? sanitizeBase64(image) : undefined
  const sanitizedText = text ? sanitizeText(text) : undefined
  const sanitizedPhone = phoneNumber ? sanitizePhone(phoneNumber) : undefined

  // 2. SSE streaming — simulate realistic pipeline steps
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      function sendEvent(data: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        sendEvent({ step: 'extracting' })
        await sleep(650)

        sendEvent({ step: 'checking_tools' })
        await sleep(750)

        sendEvent({ step: 'analyzing' })
        await sleep(900)

        sendEvent({ step: 'scoring' })
        await sleep(500)

        const result = generateMockRiskReport({
          imageBase64: sanitizedImage ?? undefined,
          text: sanitizedText,
          manualPhone: sanitizedPhone,
          language,
        })

        sendEvent({ step: 'complete', success: true, data: result })
      } catch {
        sendEvent({
          step: 'error',
          success: false,
          error: { code: 'ANALYSIS_FAILED', message: 'Demo analysis failed. Please try again.' },
        })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export function GET() {
  return NextResponse.json(
    { success: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST' } },
    { status: 405 }
  )
}
