/** Recipient parsing + merge tags (synced with api emailMerge.js) */

import { containsForbiddenDash, sanitizePublishedText } from './contentSanitize.js'
import { applyEmailContentShuffle, hashSeed } from './emailShuffle.js'

export function buildMergeData({ email, name = '', company = '', niche = '' }) {
  const nameTrim = String(name || '').trim()
  const firstName = nameTrim.split(/\s+/).filter(Boolean)[0] || ''
  const companyTrim = company.trim()
  const nicheTrim = niche.trim()
  const business = companyTrim || nicheTrim
  const nicheLabel = nicheTrim || companyTrim || 'your industry'
  const companyLabel = companyTrim || 'your company'
  const greeting = firstName ? `Hi ${firstName}` : nameTrim ? `Hi ${nameTrim}` : 'Hi there'

  let painOpener = 'Many teams in your space'
  if (companyTrim && nicheTrim) {
    painOpener = `Many ${nicheTrim} teams, including folks at ${companyTrim}`
  } else if (companyTrim) {
    painOpener = `Teams at ${companyTrim}`
  } else if (nicheTrim) {
    painOpener = `Many ${nicheTrim} businesses`
  }

  return {
    email,
    name: nameTrim,
    firstName,
    company: companyTrim,
    niche: nicheTrim,
    business,
    industry: nicheTrim,
    companyLabel,
    nicheLabel,
    businessLabel: business || 'your business',
    greeting,
    painOpener,
  }
}

export function mergeTemplate(template, data) {
  if (!template) return ''
  const merged = template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    const v = data[key]
    return v != null ? String(v) : ''
  })
  // Never shuffle HTML — keeps Schedule meeting hrefs on the calendar URL.
  const looksLikeHtml = /<\/?(?:html|table|a|p|div|td)\b/i.test(merged)
  if (looksLikeHtml) {
    return sanitizePublishedText(merged)
  }
  const seed = hashSeed(data.email || data._previewKey || 'preview')
  const varied = applyEmailContentShuffle(merged, seed)
  return sanitizePublishedText(varied)
}

export function analyzePainFocusedEmail(subject, body) {
  const text = `${subject}\n${body}`
  const issues = []

  if (containsForbiddenDash(text)) {
    issues.push({
      severity: 'error',
      message: 'Em dashes (—) are not allowed in email copy. Use a comma or period instead.',
    })
  }
  const selfPitch = [
    /\b(our (product|service|platform|agency|company|solution))\b/i,
    /\b(we offer|we provide|hire us|book a demo|schedule a call with us)\b/i,
    /\b(buy now|limited offer|%\s*off|free trial of our)\b/i,
  ]
  const painSignals = [
    /\b(struggle|challenge|pain|friction|bottleneck|slow|leak|churn|waste)\b/i,
    /\b(how (teams|founders|operators)|many .+ (face|deal with))\b/i,
    /\{\{\s*(niche|company|painOpener|business)\s*\}\}/i,
  ]

  for (const re of selfPitch) {
    if (re.test(text)) {
      issues.push({
        severity: 'warn',
        message: 'Sounds like you are selling yourself — refocus on the recipient’s problem.',
      })
      break
    }
  }

  const hasPain = painSignals.some((re) => re.test(text))
  if (!hasPain && text.length > 60) {
    issues.push({
      severity: 'info',
      message: 'Tip: mention their niche/company or a specific pain (use {{niche}}, {{company}}, {{painOpener}}).',
    })
  }

  return { ok: issues.every((i) => i.severity !== 'error'), issues }
}
