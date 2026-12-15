/**
 * AI studio routes (/api/ai/*). Workspace scoped from req.workspaceId and gated on an
 * active plan with Compose. Ideas never publish on their own: only the approve call turns
 * an idea into a Draft or a ScheduledPost, through the same code the composer uses.
 */
import { Router } from 'express'
import crypto from 'node:crypto'
import { requirePlanFeature } from '../middleware/planGate.js'
import { AiError, aiConfigured, generateText, AI_MODELS } from '../ai/gateway.js'
import {
  AI_CHANNEL_LIMITS,
  NO_TAG_CHANNELS,
  buildIdeasPrompt,
  cleanCopy,
  cleanTags,
  ideasSchema,
  parseIdeasRequest,
  publishedText,
  systemPromptForMode,
  validateIdeas,
} from '../ai/ideas.js'
import { ideaStore } from '../ai/ideaStore.js'
import { AI_CREDIT_COSTS, CreditsError, balance, refund, reserve, settle, usage } from '../lib/credits.js'
import { upsertDraft, prepareScheduledPost, createScheduledPost } from '../lib/postCreate.js'
import { logger } from '../lib/logger.js'

const router = Router()
const gate = requirePlanFeature('compose')
const IDEA_STATUSES = ['draft', 'approved', 'rejected', 'scheduled']

function sendError(res, err) {
  if (err instanceof AiError || err instanceof CreditsError) {
    return res.status(err.status).json({ ok: false, code: err.code, error: err.message })
  }
  logger.error('AI route failed', { error: err?.message })
  return res.status(500).json({ ok: false, code: 'SERVER_ERROR', error: 'Something went wrong. Try again.' })
}

const bad = (res, status, code, error) => res.status(status).json({ ok: false, code, error })

function mapIdea(d) {
  return {
    id: String(d._id),
    topic: d.topic,
    productRef: d.productRef || '',
    angle: d.angle,
    channels: d.channels || Object.keys(d.copy || {}),
    copy: d.copy || {},
    tags: d.tags || [],
    status: d.status,
    creditsCharged: d.creditsCharged || 0,
    model: d.model || '',
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : null,
    result: d.result || null,
  }
}

router.get('/ai/credits', gate, async (req, res) => {
  try {
    const out = await balance(req.workspaceId, req.subscription.plan)
    res.json({ ok: true, ...out, aiConfigured: aiConfigured() })
  } catch (err) {
    sendError(res, err)
  }
})

router.post('/ai/ideas', gate, async (req, res) => {
  const parsed = parseIdeasRequest(req.body || {})
  if (!parsed.ok) return bad(res, 400, parsed.code, parsed.error)
  if (!aiConfigured()) {
    return bad(res, 503, 'AI_NOT_CONFIGURED', 'AI is not configured on this server yet.')
  }
  const { topic, channels, count, tone, productRef, mode } = parsed.value
  const plan = req.subscription.plan
  const cost = AI_CREDIT_COSTS.postPack

  try {
    const reservation = await reserve(req.workspaceId, plan, 'postPack', cost, {
      channel: channels.join(','),
      mode,
    })
    let saved
    try {
      const out = await generateText({
        task: 'ideas',
        model: AI_MODELS.ideas,
        system: systemPromptForMode(mode),
        prompt: buildIdeasPrompt(parsed.value),
        schema: ideasSchema(channels),
        validate: (data) => validateIdeas(data, channels, count),
      })
      if (!out.data.length) {
        throw new AiError('AI_INVALID_OUTPUT', 'The AI returned no idea that fits the channel limits. Try again.', 502)
      }
      const batchId = crypto.randomUUID()
      saved = await ideaStore().insertIdeas(
        out.data.map((idea) => ({
          workspaceId: req.workspaceId,
          batchId,
          topic,
          productRef,
          tone,
          channels,
          ...idea,
          status: 'draft',
          creditsCharged: cost,
          model: out.model,
        })),
      )
      await settle(reservation)
    } catch (err) {
      await refund(reservation).catch((e) => logger.error('Credit refund failed', { error: e?.message }))
      throw err
    }
    const bal = await balance(req.workspaceId, plan)
    res.json({
      ok: true,
      ideas: saved.map((d) => {
        const { id, angle, copy, tags, status } = mapIdea(d)
        return { id, angle, copy, tags, status }
      }),
      creditsCharged: cost,
      balance: bal.balance,
    })
  } catch (err) {
    sendError(res, err)
  }
})

router.get('/ai/ideas', gate, async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
    if (status && !IDEA_STATUSES.includes(status)) {
      return bad(res, 400, 'VALIDATION', `Status must be one of ${IDEA_STATUSES.join(', ')}.`)
    }
    const rows = await ideaStore().listIdeas(req.workspaceId, { status: status || undefined, limit: 100 })
    res.json({ ok: true, ideas: rows.map(mapIdea) })
  } catch (err) {
    sendError(res, err)
  }
})

/** Load an idea for a change; sends 404 or 409 and returns null when it cannot change. */
async function loadDraftIdea(req, res) {
  const idea = await ideaStore().getIdea(req.workspaceId, req.params.id)
  if (!idea) {
    bad(res, 404, 'NOT_FOUND', 'Idea not found.')
    return null
  }
  if (idea.status !== 'draft') {
    bad(res, 409, 'IDEA_NOT_DRAFT', `This idea is already ${idea.status}.`)
    return null
  }
  return idea
}

router.patch('/ai/ideas/:id', gate, async (req, res) => {
  try {
    const idea = await loadDraftIdea(req, res)
    if (!idea) return
    const { copy, tags } = req.body || {}
    const set = {}
    if (copy !== undefined) {
      if (!copy || typeof copy !== 'object' || Array.isArray(copy)) {
        return bad(res, 400, 'VALIDATION', 'Copy must be an object keyed by channel.')
      }
      const next = { ...(idea.copy || {}) }
      for (const [ch, text] of Object.entries(copy)) {
        if (!idea.channels.includes(ch)) {
          return bad(res, 400, 'INVALID_CHANNEL', `Channel ${ch} is not part of this idea.`)
        }
        const clean = cleanCopy(ch, text)
        if (!clean) {
          return bad(res, 400, 'CHANNEL_LIMIT', `${ch} copy must be 1 to ${AI_CHANNEL_LIMITS[ch]} characters.`)
        }
        next[ch] = clean
      }
      set.copy = next
    }
    if (tags !== undefined) {
      if (!Array.isArray(tags)) return bad(res, 400, 'VALIDATION', 'Tags must be a list.')
      set.tags = cleanTags(tags)
    }
    if (!Object.keys(set).length) return bad(res, 400, 'VALIDATION', 'Send copy or tags to change.')
    const updated = await ideaStore().updateDraftIdea(req.workspaceId, idea._id, set)
    if (!updated) return bad(res, 409, 'IDEA_NOT_DRAFT', 'This idea can no longer be edited.')
    res.json({ ok: true, idea: mapIdea(updated) })
  } catch (err) {
    sendError(res, err)
  }
})

/** Channels with the same final copy share one post; others get their own. */
function groupByCopy(channels, copy) {
  const groups = []
  for (const ch of channels) {
    const g = groups.find((x) => x.body === copy[ch])
    if (g) g.channels.push(ch)
    else groups.push({ body: copy[ch], channels: [ch] })
  }
  return groups
}

function postStateFor(group, tags, ideaId, timezone) {
  const tagged = group.channels.filter((c) => !NO_TAG_CHANNELS.includes(c))
  return {
    body: group.body,
    hashtags: tags.map((tag, i) => ({
      id: `ai-${ideaId}-${i}`,
      tag,
      platforms: Object.fromEntries(tagged.map((c) => [c, true])),
    })),
    platforms: Object.fromEntries(group.channels.map((c) => [c, true])),
    timezone,
    aiIdeaId: String(ideaId),
  }
}

router.post('/ai/ideas/:id/approve', gate, async (req, res) => {
  const ws = req.workspaceId
  let locked = null
  try {
    const { channels: wanted, scheduledAt, timezone } = req.body || {}
    if (!(await loadDraftIdea(req, res))) return
    locked = await ideaStore().lockDraftIdea(ws, req.params.id)
    if (!locked) return bad(res, 409, 'IDEA_BUSY', 'This idea is being approved already.')

    const channels = wanted === undefined ? locked.channels : wanted
    if (!Array.isArray(channels) || !channels.length || channels.some((c) => !locked.channels.includes(c))) {
      await ideaStore().unlockIdea(ws, locked._id)
      return bad(res, 400, 'INVALID_CHANNEL', 'Channels must be a non-empty subset of the idea channels.')
    }
    const tags = locked.tags || []
    for (const ch of channels) {
      if (publishedText(ch, locked.copy[ch], tags).length > AI_CHANNEL_LIMITS[ch]) {
        await ideaStore().unlockIdea(ws, locked._id)
        return bad(res, 400, 'CHANNEL_LIMIT', `${ch} post is over ${AI_CHANNEL_LIMITS[ch]} characters with its tags. Edit the copy or tags.`)
      }
    }

    const groups = groupByCopy(channels, locked.copy)
    const tz = typeof timezone === 'string' && timezone ? timezone.slice(0, 64) : 'UTC'
    const ids = []
    let kind

    if (scheduledAt !== undefined && scheduledAt !== null && scheduledAt !== '') {
      kind = 'scheduled'
      const prepared = []
      for (const group of groups) {
        const check = await prepareScheduledPost({
          workspaceId: ws,
          postState: postStateFor(group, tags, locked._id, tz),
          platforms: group.channels,
          scheduledAt,
          timezone: tz,
        })
        if (!check.ok) {
          await ideaStore().unlockIdea(ws, locked._id)
          return bad(res, check.status, 'SCHEDULE_INVALID', check.error)
        }
        prepared.push(check.prepared)
      }
      for (const p of prepared) ids.push(String((await createScheduledPost(p))._id))
    } else {
      kind = 'draft'
      for (const group of groups) {
        const clientId = crypto.randomUUID()
        const state = postStateFor(group, tags, locked._id, tz)
        const title = group.body.length > 56 ? `${group.body.slice(0, 56)}...` : group.body
        await upsertDraft(ws, clientId, {
          title,
          body: state.body,
          hashtags: state.hashtags,
          platforms: state.platforms,
          publishMode: 'now',
          scheduledAt: '',
          timezone: tz,
        })
        ids.push(clientId)
      }
    }

    await ideaStore().finishIdea(ws, locked._id, {
      status: kind === 'draft' ? 'approved' : 'scheduled',
      result: { kind, ids, channels, at: new Date() },
    })
    res.json({ ok: true, kind, id: ids[0], ids })
  } catch (err) {
    if (locked) await ideaStore().unlockIdea(ws, locked._id).catch(() => {})
    sendError(res, err)
  }
})

router.post('/ai/ideas/:id/reject', gate, async (req, res) => {
  try {
    const idea = await loadDraftIdea(req, res)
    if (!idea) return
    const updated = await ideaStore().updateDraftIdea(req.workspaceId, idea._id, { status: 'rejected' })
    if (!updated) return bad(res, 409, 'IDEA_NOT_DRAFT', 'This idea can no longer be rejected.')
    res.json({ ok: true })
  } catch (err) {
    sendError(res, err)
  }
})

router.get('/ai/usage', gate, async (req, res) => {
  try {
    let days = 30
    if (req.query.days !== undefined) {
      days = Number(req.query.days)
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        return bad(res, 400, 'VALIDATION', 'Days must be 1 to 365.')
      }
    }
    const { since, ...out } = await usage(req.workspaceId, req.subscription.plan, days)
    const totals = await ideaStore().postTotals(req.workspaceId, since)
    res.json({ ok: true, ...out, totals })
  } catch (err) {
    sendError(res, err)
  }
})

export default router
