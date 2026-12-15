/**
 * Shared creation paths for drafts and scheduled posts. Used by the composer routes
 * (routes/publish.js, routes/data.js) and the AI studio approval (routes/ai.js), so
 * an approved AI idea goes through exactly the same checks as a hand-written post.
 */
import { Draft } from '../models/Draft.js'
import { ScheduledPost } from '../models/ScheduledPost.js'
import { getWorkspaceConfig, resolveConfig } from './configStore.js'
import { refreshLinkedInTokenIfNeeded } from './linkedinOAuth.js'
import {
  isMetaConfigured,
  canPublishLinkedIn,
  isRedditConfigured,
  isQuoraConfigured,
  platformsFromState,
} from './platforms.js'
import { validateCommunityPublish } from './contentPolicy.js'
import { sanitizePostState } from './contentSanitize.js'
import { validatePoll, hasPostContent } from './pollPolicy.js'
import { broadcastEvent } from './events.js'

/** Upsert one draft by (workspaceId, clientId). Same write the PUT /drafts route makes. */
export async function upsertDraft(workspaceId, clientId, payload) {
  return Draft.findOneAndUpdate(
    { workspaceId, clientId },
    { workspaceId, clientId, ...payload },
    { upsert: true, new: true, lean: true },
  )
}

/**
 * Validate a schedule request without writing anything.
 * Returns { ok: true, prepared } or { ok: false, status, error, analysis? }.
 */
export async function prepareScheduledPost({
  workspaceId,
  postState: rawState,
  platforms: enabled,
  scheduledAt,
  timezone,
  bodyConfig,
}) {
  const postState = sanitizePostState(rawState)
  const platforms = enabled || platformsFromState(postState)

  if (!platforms?.length) return { ok: false, status: 400, error: 'No platforms selected.' }
  if (!hasPostContent(postState)) {
    return { ok: false, status: 400, error: 'Post body or poll is required.' }
  }

  const pollCheck = validatePoll(postState, platforms)
  if (!pollCheck.ok) return { ok: false, status: 400, error: pollCheck.error }

  const when = new Date(scheduledAt || postState.scheduledAt)
  if (Number.isNaN(when.getTime()) || when <= new Date()) {
    return { ok: false, status: 400, error: 'Scheduled time must be in the future.' }
  }

  let config = await getWorkspaceConfig(workspaceId)
  config = await refreshLinkedInTokenIfNeeded(workspaceId)
  config = resolveConfig(config, bodyConfig)

  const communityCheck = validateCommunityPublish(postState.body, platforms, postState)
  if (!communityCheck.ok) {
    return { ok: false, status: 400, error: communityCheck.error, analysis: communityCheck.analysis }
  }

  const needsMeta = platforms.some((p) => p === 'instagram' || p === 'facebook')
  if (needsMeta && !isMetaConfigured(config.meta)) {
    return { ok: false, status: 400, error: 'Meta is not configured in database.' }
  }
  if (platforms.includes('linkedin') && !canPublishLinkedIn(config.linkedin)) {
    return { ok: false, status: 400, error: 'LinkedIn is not ready for scheduled publish.' }
  }
  if (platforms.includes('reddit') && !isRedditConfigured(config.reddit)) {
    return { ok: false, status: 400, error: 'Reddit is not configured in database.' }
  }
  if (platforms.includes('quora') && !isQuoraConfigured(config.quora)) {
    return { ok: false, status: 400, error: 'Quora profile URL is required in API Config.' }
  }

  return {
    ok: true,
    prepared: {
      workspaceId,
      body: postState.body || pollCheck.poll?.question || '',
      platforms,
      scheduledAt: when,
      timezone: timezone || postState.timezone,
      postState,
    },
  }
}

/** Write a prepared scheduled post and notify listeners. Nothing publishes here. */
export async function createScheduledPost(prepared) {
  const doc = await ScheduledPost.create({ ...prepared, status: 'scheduled' })
  broadcastEvent('POST_SCHEDULED', {
    workspaceId: prepared.workspaceId,
    id: doc._id.toString(),
    platforms: prepared.platforms,
    scheduledAt: prepared.scheduledAt.toISOString(),
  })
  return doc
}
