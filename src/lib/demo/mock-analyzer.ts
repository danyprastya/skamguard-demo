/**
 * Demo Mode Mock Analyzer — Portfolio Standalone Build
 *
 * Replaces paid external APIs (Gemini / Vertex AI, VirusTotal, Firebase)
 * with realistic, randomized Malaysian scam scenarios while preserving
 * the exact RiskReport, URLCheckResult, and PhoneCheckResult contracts.
 *
 * @module lib/demo/mock-analyzer
 */

import { classifyRiskLevel, HIGH_RISK_TLDS, FREE_DOMAIN_PROVIDERS } from '@/lib/constants/risk-thresholds'
import { ACTION_TYPE_METADATA } from '@/data/actionPlans'
import { detectBankPhishing } from '@/data/bankDomains'
import scammerDb from '@/data/scammer-phones.json'
import type {
  RiskReport,
  Verdict,
  ScamTypeId,
  ActionItem,
  ActionType,
  URLCheckResult,
  PhoneCheckResult,
  ExtractedContent,
} from '@/types/analysis'

const SEMAK_MULE_BASE = 'https://semakmule.rmp.gov.my'

interface LocalizedAction {
  type: ActionType
  label: string
}

interface DemoScenario {
  verdict: Verdict
  scoreRange: [number, number]
  scamType: ScamTypeId
  redFlags: { BM: string[]; EN: string[] }
  explanation: { BM: string; EN: string }
  actionPlan: { BM: LocalizedAction[]; EN: LocalizedAction[] }
  sampleMessage: { BM: string; EN: string }
}

const DEMO_SCENARIOS: DemoScenario[] = [
  // ─── DANGEROUS scenarios ───
  {
    verdict: 'DANGEROUS',
    scoreRange: [82, 96],
    scamType: 'macauScam',
    redFlags: {
      BM: [
        'Menyamar sebagai pihak berkuasa (PDRM / Mahkamah / LHDN)',
        'Menggunakan taktik ugutan dan desakan tindakan segera dalam 24 jam',
        'Meminta pindahan wang ke "akaun selamat" untuk siasatan',
        'Nombor telefon dilaporkan berulang kali dalam rekod komuniti',
      ],
      EN: [
        'Impersonates law enforcement or government authorities (PDRM / Court / LHDN)',
        'Uses intimidation and extreme urgency ("within 24 hours")',
        'Requests transferring funds to a "safe account" for investigation',
        'Phone number has multiple reports in community records',
      ],
    },
    explanation: {
      BM: 'Mesej ini menunjukkan ciri-ciri klasik Macau Scam. Pihak berkuasa Malaysia (PDRM, LHDN, Mahkamah) tidak pernah menghubungi orang awam melalui WhatsApp atau meminta wang dipindahkan ke akaun sementara untuk tujuan siasatan. Sila tamatkan komunikasi serta-merta.',
      EN: 'This message exhibits classic Macau Scam patterns. Malaysian authorities (PDRM, LHDN, Courts) never contact citizens via WhatsApp or request fund transfers into a temporary "safe account" for investigation. End all communication immediately.',
    },
    actionPlan: {
      BM: [
        { type: 'do_not_pay', label: 'JANGAN pindahkan wang ke mana-mana akaun' },
        { type: 'call_nsrc', label: 'Hubungi NSRC 997 segera (8 pagi - 8 malam)' },
        { type: 'call_police', label: 'Buat laporan polis di balai berhampiran / 999' },
        { type: 'check_semak_mule', label: 'Semak nombor / akaun di portal Semak Mule' },
        { type: 'block_number', label: 'Sekat nombor penghantar dengan segera' },
      ],
      EN: [
        { type: 'do_not_pay', label: 'DO NOT transfer money to any account' },
        { type: 'call_nsrc', label: 'Call NSRC 997 immediately (8 AM - 8 PM)' },
        { type: 'call_police', label: 'File a police report at the nearest station / 999' },
        { type: 'check_semak_mule', label: 'Verify the number / account on Semak Mule' },
        { type: 'block_number', label: 'Block the sender number immediately' },
      ],
    },
    sampleMessage: {
      BM: '[AMARAN PDRM] Akaun bank anda dikaitkan dengan siasatan pengubahan wang haram. Sila hubungi Inspektor segera dalam masa 2 jam.',
      EN: '[PDRM ALERT] Your bank account is linked to a money laundering investigation. Contact the Inspector within 2 hours.',
    },
  },
  {
    verdict: 'DANGEROUS',
    scoreRange: [76, 94],
    scamType: 'phishing',
    redFlags: {
      BM: [
        'Pautan mencurigakan yang meniru laman perbankan rasmi Malaysia',
        'Mendesak pengguna mengemas kini kata laluan atau TAC/OTP',
        'Menggunakan domain percuma atau TLD berisiko tinggi',
        'Ancaman penggantungan akaun secara tiba-tiba',
      ],
      EN: [
        'Suspicious link impersonating an official Malaysian banking site',
        'Pressures the user to update password or share TAC/OTP',
        'Uses a free domain provider or high-risk TLD',
        'Threatens sudden account suspension',
      ],
    },
    explanation: {
      BM: 'Ini berkemungkinan besar serangan pancingan data (Phishing). Bank di Malaysia tidak pernah menghantar pautan melalui SMS atau WhatsApp untuk meminta maklumat log masuk, nombor kad, atau kod TAC/OTP. Jangan klik pautan tersebut.',
      EN: 'This is highly likely a Phishing attack. Malaysian banks never send links via SMS or WhatsApp asking for login credentials, card details, or TAC/OTP codes. Do not click the link.',
    },
    actionPlan: {
      BM: [
        { type: 'do_not_click', label: 'JANGAN klik pautan yang diberikan' },
        { type: 'call_bnm', label: 'Hubungi BNMTELELINK (1-300-88-5465)' },
        { type: 'report_skmm', label: 'Laporkan pautan ke portal aduan SKMM' },
        { type: 'verify_official', label: 'Log masuk hanya melalui aplikasi rasmi bank' },
        { type: 'delete_message', label: 'Padam mesej ini selepas membuat laporan' },
      ],
      EN: [
        { type: 'do_not_click', label: 'DO NOT click the provided link' },
        { type: 'call_bnm', label: 'Call BNMTELELINK (1-300-88-5465)' },
        { type: 'report_skmm', label: 'Report the phishing link to SKMM / MCMC' },
        { type: 'verify_official', label: 'Log in only through your official banking app' },
        { type: 'delete_message', label: 'Delete this message after reporting' },
      ],
    },
    sampleMessage: {
      BM: 'Akaun bank anda akan disekat hari ini. Sila sahkan maklumat log masuk dan TAC di pautan yang diberi.',
      EN: 'Your bank account will be suspended today. Verify your login credentials and TAC via the provided link.',
    },
  },
  {
    verdict: 'DANGEROUS',
    scoreRange: [70, 88],
    scamType: 'investmentScam',
    redFlags: {
      BM: [
        'Menjanjikan pulangan luar biasa tinggi tanpa risiko',
        'Mendesak deposit awal segera untuk mengunci kuota pelaburan',
        'Tiada lesen atau pengesahan Suruhanjaya Sekuriti / BNM',
      ],
      EN: [
        'Promises unrealistically high guaranteed returns with zero risk',
        'Pressures for an immediate upfront deposit to lock in a slot',
        'No verifiable Securities Commission (SC) or BNM license',
      ],
    },
    explanation: {
      BM: 'Tawaran ini mempunyai ciri-ciri penipuan pelaburan (Investment Scam). Sebarang skim yang menjanjikan pulangan tetap tinggi dalam masa singkat hampir pasti satu penipuan. Sentiasa semak senarai amaran pengguna Bank Negara Malaysia.',
      EN: 'This offer bears strong hallmarks of an Investment Scam. Any scheme promising high guaranteed returns in a short time is almost certainly fraudulent. Always check the Bank Negara Malaysia Consumer Alert list.',
    },
    actionPlan: {
      BM: [
        { type: 'do_not_pay', label: 'JANGAN buat sebarang deposit atau bayaran' },
        { type: 'report_bnm', label: 'Semak & lapor melalui BNM Consumer Alert' },
        { type: 'check_semak_mule', label: 'Semak akaun penerima di Semak Mule' },
        { type: 'block_number', label: 'Sekat nombor dan tinggalkan kumpulan sembang' },
      ],
      EN: [
        { type: 'do_not_pay', label: 'DO NOT make any deposit or payment' },
        { type: 'report_bnm', label: 'Verify & report via BNM Consumer Alert' },
        { type: 'check_semak_mule', label: 'Check recipient account on Semak Mule' },
        { type: 'block_number', label: 'Block the number and leave the chat group' },
      ],
    },
    sampleMessage: {
      BM: 'Peluang pelaburan eksklusif! Modal RM300, pulangan terjamin RM3,500 dalam 3 hari sahaja. Tempat terhad.',
      EN: 'Exclusive investment opportunity! Capital RM300, guaranteed return RM3,500 in just 3 days. Limited slots.',
    },
  },

  // ─── SUSPICIOUS scenarios ───
  {
    verdict: 'SUSPICIOUS',
    scoreRange: [42, 59],
    scamType: 'jobScam',
    redFlags: {
      BM: [
        'Tawaran kerja sambilan dengan gaji lumayan untuk tugas mudah',
        'Menghubungi terus melalui WhatsApp/Telegram tanpa permohonan rasmi',
        'Memerlukan pengesahan akaun atau tugasan berbayar sebelum gaji dilepaskan',
      ],
      EN: [
        'Part-time job offer promising high pay for simple tasks',
        'Direct outreach via WhatsApp/Telegram with no formal application',
        'Requires account verification or prepaid tasks before payouts',
      ],
    },
    explanation: {
      BM: 'Mesej ini mencurigakan dan sepadan dengan corak penipuan kerja sambilan (Job Scam). Banyak sindiket memulakan dengan bayaran kecil yang benar sebelum meminta mangsa memasukkan jumlah wang yang lebih besar. Sahkan identiti syarikat terlebih dahulu.',
      EN: 'This message looks suspicious and resembles common Job Scam tactics. Syndicates often start with small genuine payouts before asking victims to deposit larger sums. Verify the company through official channels first.',
    },
    actionPlan: {
      BM: [
        { type: 'do_not_pay', label: 'JANGAN bayar sebarang yuran pendaftaran atau tugasan' },
        { type: 'verify_official', label: 'Sahkan kewujudan syarikat melalui laman rasmi' },
        { type: 'do_not_respond', label: 'Elakkan berkongsi maklumat peribadi atau IC' },
        { type: 'check_semak_mule', label: 'Semak nombor telefon di Semak Mule' },
      ],
      EN: [
        { type: 'do_not_pay', label: 'DO NOT pay any registration or task fees' },
        { type: 'verify_official', label: 'Verify the company on its official website' },
        { type: 'do_not_respond', label: 'Avoid sharing personal details or IC number' },
        { type: 'check_semak_mule', label: 'Check the phone number on Semak Mule' },
      ],
    },
    sampleMessage: {
      BM: 'Hai, kami mencari pekerja sambilan dari rumah. Gaji RM150–RM400 sehari hanya dengan tekan "like" video.',
      EN: 'Hi, we are hiring part-time remote workers. Earn RM150–RM400 daily just by liking videos.',
    },
  },
  {
    verdict: 'SUSPICIOUS',
    scoreRange: [35, 55],
    scamType: 'parcelScam',
    redFlags: {
      BM: [
        'Tuntutan bungkusan tertahan tanpa nombor penjejakan rasmi',
        'Pengirim tidak dikenali meminta bayaran pelepasan kecil',
        'Menggunakan bahasa tergesa-gesa supaya penerima segera membalas',
      ],
      EN: [
        'Claims a parcel is held without an official tracking number',
        'Unknown sender requests a small clearance fee',
        'Uses urgent wording to push for an immediate reply',
      ],
    },
    explanation: {
      BM: 'Terdapat beberapa petanda mencurigakan berkaitan penipuan bungkusan (Parcel Scam). Syarikat kurier rasmi tidak akan meminta bayaran tambahan melalui pautan tidak rasmi atau nombor peribadi. Sahkan terus di aplikasi rasmi kurier.',
      EN: 'There are several suspicious indicators typical of a Parcel Scam. Legitimate courier companies do not demand extra fees via unofficial links or personal phone numbers. Always verify directly in the official courier app.',
    },
    actionPlan: {
      BM: [
        { type: 'verify_official', label: 'Semak status bungkusan di aplikasi rasmi kurier' },
        { type: 'do_not_click', label: 'JANGAN klik pautan pembayaran yang dihantar' },
        { type: 'check_semak_mule', label: 'Semak nombor penghantar di Semak Mule' },
        { type: 'do_not_respond', label: 'Jangan balas mesej sekiranya anda tiada pesanan' },
      ],
      EN: [
        { type: 'verify_official', label: 'Check parcel status on the official courier app' },
        { type: 'do_not_click', label: 'DO NOT click any payment link sent in the message' },
        { type: 'check_semak_mule', label: 'Check sender number on Semak Mule' },
        { type: 'do_not_respond', label: 'Do not reply if you did not place an order' },
      ],
    },
    sampleMessage: {
      BM: 'Bungkusan anda ditahan di kastam. Sila selesaikan caj pelepasan RM12.50 sebelum 5 petang ini.',
      EN: 'Your parcel is held at customs. Please settle the RM12.50 clearance fee before 5 PM today.',
    },
  },

  // ─── SAFE scenarios ───
  {
    verdict: 'SAFE',
    scoreRange: [5, 22],
    scamType: null,
    redFlags: {
      BM: [],
      EN: [],
    },
    explanation: {
      BM: 'Tiada petunjuk penipuan berisiko tinggi yang dikesan dalam kandungan ini. Nada mesej kelihatan normal, tiada pautan pancingan data atau desakan bayaran yang dikenal pasti. Namun, sentiasa berwaspada dan elakkan berkongsi kod OTP.',
      EN: 'No high-risk scam indicators were detected in this content. The tone appears normal, with no phishing links or urgent payment demands identified. Still, remain cautious and never share your OTP codes.',
    },
    actionPlan: {
      BM: [
        { type: 'verify_official', label: 'Sentiasa sahkan maklumat sensitif melalui saluran rasmi' },
        { type: 'info', label: 'Jangan sekali-kali berkongsi TAC/OTP atau nombor PIN anda' },
      ],
      EN: [
        { type: 'verify_official', label: 'Always verify sensitive requests via official channels' },
        { type: 'info', label: 'Never share your TAC/OTP or PIN with anyone' },
      ],
    },
    sampleMessage: {
      BM: 'Terima kasih kerana menghubungi kami. Temu janji anda telah disahkan pada hari Isnin jam 10:00 pagi.',
      EN: 'Thank you for reaching out. Your appointment is confirmed for Monday at 10:00 AM.',
    },
  },
  {
    verdict: 'SAFE',
    scoreRange: [2, 16],
    scamType: null,
    redFlags: {
      BM: [],
      EN: [],
    },
    explanation: {
      BM: 'Analisis menunjukkan kandungan ini berkemungkinan selamat. Tiada rekod penipuan ditemui pada nombor atau pautan yang diperiksa, dan tidak terdapat manipulasi emosi atau taktik ugutan.',
      EN: 'Analysis indicates this content is likely safe. No scam records were found for the checked number or link, and there are no signs of emotional manipulation or intimidation tactics.',
    },
    actionPlan: {
      BM: [
        { type: 'info', label: 'Tiada tindakan kecemasan diperlukan buat masa ini' },
        { type: 'verify_official', label: 'Laporkan semula jika penghantar meminta bayaran pelik kemudian' },
      ],
      EN: [
        { type: 'info', label: 'No urgent action is needed right now' },
        { type: 'verify_official', label: 'Re-check if the sender later asks for unusual payments' },
      ],
    },
    sampleMessage: {
      BM: 'Hai, ini peringatan mesra untuk mesyuarat pasukan kita petang ini jam 3:00 petang.',
      EN: 'Hi, just a friendly reminder about our team meeting this afternoon at 3:00 PM.',
    },
  },
]

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pickScenario(): DemoScenario {
  // Weighted slightly toward varied verdicts so every demo click feels exciting
  const roll = Math.random()
  let pool: DemoScenario[]
  if (roll < 0.4) {
    pool = DEMO_SCENARIOS.filter((s) => s.verdict === 'DANGEROUS')
  } else if (roll < 0.72) {
    pool = DEMO_SCENARIOS.filter((s) => s.verdict === 'SUSPICIOUS')
  } else {
    pool = DEMO_SCENARIOS.filter((s) => s.verdict === 'SAFE')
  }
  return pool[Math.floor(Math.random() * pool.length)]
}

function extractDomain(url: string): string {
  try {
    const withProtocol = url.startsWith('http') ? url : `https://${url}`
    return new URL(withProtocol).hostname.toLowerCase()
  } catch {
    return url.split('/')[0].toLowerCase()
  }
}

function extractFromText(text: string): { urls: string[]; phoneNumbers: string[] } {
  const urlRegex = /(https?:\/\/[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?)/gi
  const phoneRegex = /(?:\+?60|0)1[0-9][\s-]?\d{3,4}[\s-]?\d{3,4}/g

  const urls = Array.from(new Set((text.match(urlRegex) || []).map((u) => u.replace(/[.,;:!?]+$/, ''))))
  const phoneNumbers = Array.from(new Set((text.match(phoneRegex) || []).map((p) => p.replace(/[\s-]/g, ''))))
  return { urls, phoneNumbers }
}

function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/\s|-|\(|\)/g, '')
  if (cleaned.startsWith('+60')) return cleaned
  if (cleaned.startsWith('60') && cleaned.length >= 11) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+6${cleaned}`
  return cleaned
}

function buildSemakMuleUrl(phone: string): string {
  const digits = phone.replace(/^\+60/, '0').replace(/\D/g, '')
  return `${SEMAK_MULE_BASE}/?phone=${encodeURIComponent(digits)}`
}

/**
 * Generates a realistic mocked URL security check (replaces VirusTotal API).
 */
export function generateMockUrlCheck(url: string, forcedVerdict?: Verdict): URLCheckResult {
  const domain = extractDomain(url)
  const parts = domain.split('.')
  const tld = parts.length > 1 ? `.${parts[parts.length - 1]}` : ''
  const isHighRiskTld = (HIGH_RISK_TLDS as readonly string[]).includes(tld)
  const isFreeDomain = (FREE_DOMAIN_PROVIDERS as readonly string[]).some(
    (p) => domain === p || domain.endsWith(`.${p}`)
  )
  const bankPhishingMatch = detectBankPhishing(domain)

  const verdict: Verdict =
    forcedVerdict ??
    (bankPhishingMatch
      ? 'DANGEROUS'
      : isHighRiskTld || isFreeDomain
        ? 'SUSPICIOUS'
        : Math.random() < 0.4
          ? 'DANGEROUS'
          : Math.random() < 0.5
            ? 'SUSPICIOUS'
            : 'SAFE')

  const totalVendors = 70
  const vendorsFlagged =
    verdict === 'DANGEROUS'
      ? randomInt(12, 34)
      : verdict === 'SUSPICIOUS'
        ? randomInt(3, 9)
        : 0

  return {
    url,
    domain,
    isMalicious: verdict === 'DANGEROUS',
    vendorsFlagged,
    totalVendors,
    domainAgeDays:
      verdict === 'DANGEROUS'
        ? randomInt(2, 21)
        : verdict === 'SUSPICIOUS'
          ? randomInt(18, 95)
          : randomInt(400, 2800),
    tld,
    isFreeDomain,
    bankPhishingMatch,
    verdict,
  }
}

/**
 * Generates a realistic mocked phone number check.
 * Checks local scammer-phones.json first, then returns a realistic mock result.
 */
export function generateMockPhoneCheck(
  phoneNumber: string | null,
  forcedVerdict?: Verdict
): PhoneCheckResult {
  if (!phoneNumber || phoneNumber === 'PARTIAL') {
    return {
      number: phoneNumber || 'UNKNOWN',
      status: 'UNVERIFIED',
      reportCount: 0,
      scamType: null,
      semakMuleRedirectUrl: SEMAK_MULE_BASE,
      source: 'unverified',
    }
  }

  const normalized = normalizePhone(phoneNumber)
  const semakMuleRedirectUrl = buildSemakMuleUrl(normalized)

  // Prefer real local JSON database entry when present
  const localMatch = scammerDb.reported_numbers.find((r) => r.number === normalized)
  if (localMatch) {
    return {
      number: normalized,
      status: localMatch.status as 'SCAMMER' | 'MULE',
      reportCount: localMatch.reports,
      scamType: localMatch.type as ScamTypeId,
      semakMuleRedirectUrl,
      source: 'local_db',
    }
  }

  // Otherwise synthesize a demo result
  let status: PhoneCheckResult['status']
  let reportCount = 0
  let scamType: ScamTypeId = null

  if (forcedVerdict === 'DANGEROUS') {
    status = Math.random() < 0.7 ? 'SCAMMER' : 'MULE'
    reportCount = randomInt(4, 29)
    scamType = Math.random() < 0.5 ? 'macauScam' : 'phishing'
  } else if (forcedVerdict === 'SUSPICIOUS') {
    status = 'UNVERIFIED'
    reportCount = randomInt(1, 3)
    scamType = 'jobScam'
  } else if (forcedVerdict === 'SAFE') {
    status = 'CLEAN'
    reportCount = 0
    scamType = null
  } else {
    const r = Math.random()
    if (r < 0.35) {
      status = 'SCAMMER'
      reportCount = randomInt(5, 24)
      scamType = 'macauScam'
    } else if (r < 0.55) {
      status = 'MULE'
      reportCount = randomInt(2, 11)
      scamType = 'investmentScam'
    } else if (r < 0.8) {
      status = 'UNVERIFIED'
      reportCount = 0
      scamType = null
    } else {
      status = 'CLEAN'
      reportCount = 0
      scamType = null
    }
  }

  return {
    number: normalized,
    status,
    reportCount,
    scamType,
    semakMuleRedirectUrl,
    source: status === 'SCAMMER' || status === 'MULE' ? 'firebase_community' : 'unverified',
  }
}

/**
 * Generates a full randomized RiskReport matching the SkamGuard schema.
 */
export function generateMockRiskReport(input: {
  imageBase64?: string
  text?: string
  manualPhone?: string
  language: 'BM' | 'EN'
}): RiskReport {
  const scenario = pickScenario()
  const overallScore = randomInt(scenario.scoreRange[0], scenario.scoreRange[1])
  const riskLevel = classifyRiskLevel(overallScore)
  const lang = input.language

  // Preserve user-provided content where available
  const extractedFromInput = input.text ? extractFromText(input.text) : { urls: [], phoneNumbers: [] }
  const fallbackDemoUrls =
    input.imageBase64 && scenario.scamType === 'phishing'
      ? ['https://maybank2u-verify-secure.xyz/login']
      : []
  const fallbackDemoPhones =
    input.imageBase64 && (scenario.verdict === 'DANGEROUS' || scenario.verdict === 'SUSPICIOUS')
      ? ['+601123456789']
      : []

  const urls = extractedFromInput.urls.length > 0 ? extractedFromInput.urls : fallbackDemoUrls
  const phoneNumbers = Array.from(
    new Set([
      ...(input.manualPhone ? [normalizePhone(input.manualPhone)] : []),
      ...extractedFromInput.phoneNumbers.map(normalizePhone),
      ...(extractedFromInput.phoneNumbers.length === 0 && !input.manualPhone ? fallbackDemoPhones : []),
    ])
  )

  const messageText = input.text?.trim() || (input.imageBase64 ? scenario.sampleMessage[lang] : '')
  const extractedContent: ExtractedContent = {
    messageText,
    urls,
    phoneNumbers,
    sender: phoneNumbers[0] ?? (input.imageBase64 ? '+60123456789' : null),
  }

  const urlResults = urls.map((u) => generateMockUrlCheck(u, scenario.verdict))
  // Match original analyze.flow.ts 1:1 — checkPhone(null) always returns an object with number: 'UNKNOWN'
  const phoneResult = generateMockPhoneCheck(phoneNumbers[0] ?? null, scenario.verdict)

  const actionPlan: ActionItem[] = scenario.actionPlan[lang].map((item) => {
    const baseMeta = ACTION_TYPE_METADATA[item.type] || {}
    const metadata =
      item.type === 'check_semak_mule' && phoneResult?.semakMuleRedirectUrl
        ? { ...baseMeta, url: phoneResult.semakMuleRedirectUrl }
        : baseMeta

    return {
      type: item.type,
      label: item.label,
      ...(metadata.url && { url: metadata.url }),
      ...(metadata.phone && { phone: metadata.phone }),
    }
  })

  return {
    overallScore,
    riskLevel,
    verdict: scenario.verdict,
    scamType: scenario.scamType,
    redFlags: scenario.redFlags[lang],
    explanation: scenario.explanation[lang],
    actionPlan,
    extractedContent,
    urlResults,
    phoneResult,
    semakMuleUrl: phoneResult?.semakMuleRedirectUrl ?? null,
    timestamp: new Date().toISOString(),
  }
}
