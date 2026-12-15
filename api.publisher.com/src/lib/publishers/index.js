import { canPublishLinkedIn, buildPostText } from '../platforms.js'
import { publishToFacebook, publishToInstagram } from './meta.js'
import { publishToLinkedIn } from './linkedin.js'
import { publishToReddit } from './reddit.js'
import { publishToQuora } from './quora.js'
import { publishToPinterest } from './pinterest.js'
import { publishToThreads } from './threads.js'
import { resolvePublicImageUrl } from '../mediaHost.js'
import { hydratePostStateMedia } from '../mediaResolve.js'
import { resolveMetaPublicImageUrl } from '../metaImageUrl.js'
import { logger } from '../logger.js'
import { isPollEnabled, platformSupportsPoll } from '../pollPolicy.js'
import crypto from 'node:crypto'
import { CONNECTOR_PUBLISH_CHANNELS, publishViaConnector } from '../../connectors/index.js'

/** Same post to the same channel maps to one key, so a retried tick cannot double-post. */
function connectorIdempotencyKey(workspaceId, platform, text, imageUrl) {
  return crypto
    .createHash('sha256')
    .update([workspaceId, platform, text, imageUrl || ''].join('\u0000'))
    .digest('hex')
}

function normalizePostMedia(postState) {
  if (!postState) return postState
  if (postState.imageDataUrl) return postState
  if (!postState.imagePreview) return postState
  return { ...postState, imageDataUrl: postState.imagePreview }
}

export async function publishToAllPlatforms({ platforms, postState, config, workspaceId }) {
  const results = []
  const errors = []
  const normalizedPostState = await hydratePostStateMedia(normalizePostMedia(postState))
  const pollMode = isPollEnabled(normalizedPostState)

  for (const platform of platforms) {
    try {
      if (pollMode && !platformSupportsPoll(platform)) {
        errors.push({
          platform,
          error: `${platform} does not support polls. Skipped.`,
          skipped: true,
        })
        continue
      }

      const text = buildPostText(normalizedPostState, platform)
      if (platform === 'facebook') {
        results.push(
          await publishToFacebook({
            message: text,
            pageToken: config.meta.pageToken,
            postState: normalizedPostState,
          }),
        )
      } else if (platform === 'instagram') {
        const imageUrl = await resolvePublicImageUrl({
          postState: normalizedPostState,
          workspaceId,
          platform: 'instagram',
        })
        results.push(
          await publishToInstagram({
            message: text,
            pageToken: config.meta.pageToken,
            imageUrl,
            postState: normalizedPostState,
          }),
        )
      } else if (platform === 'linkedin') {
        if (!canPublishLinkedIn(config.linkedin)) {
          throw new Error(
            'LinkedIn access token required. Add it in API Config after OAuth.',
          )
        }
        results.push(
          await publishToLinkedIn({
            text,
            orgUrn: config.linkedin.orgUrn,
            accessToken: config.linkedin.accessToken,
            postState: normalizedPostState,
          }),
        )
      } else if (platform === 'reddit') {
        results.push(
          await publishToReddit({ text, postState: normalizedPostState, reddit: config.reddit }),
        )
      } else if (platform === 'quora') {
        results.push(
          await publishToQuora({
            text,
            quora: config.quora,
            postState: normalizedPostState,
          }),
        )
      } else if (platform === 'pinterest') {
        results.push(
          await publishToPinterest({
            text,
            postState: normalizedPostState,
            pinterest: config.pinterest,
          }),
        )
      } else if (platform === 'threads') {
        const imageUrl = await resolvePublicImageUrl({
          postState: normalizedPostState,
          workspaceId,
          platform: 'threads',
        })
        let threadsImageUrl = imageUrl
        if (imageUrl) {
          threadsImageUrl = await resolveMetaPublicImageUrl({
            imageUrl,
            imageDataUrl: normalizedPostState.imageDataUrl,
            pageToken: config.meta.pageToken,
          })
        }
        results.push(
          await publishToThreads({
            text,
            imageUrl: threadsImageUrl,
            threads: config.threads,
          }),
        )
      } else if (CONNECTOR_PUBLISH_CHANNELS.includes(platform)) {
        // TikTok, YouTube, and X go through the Zernio adapter (src/connectors). Other platforms are unchanged.
        const imageUrl = await resolvePublicImageUrl({
          postState: normalizedPostState,
          workspaceId,
          platform,
        })
        results.push(
          await publishViaConnector(platform, { workspaceId }, {
            text,
            imageUrl,
            idempotencyKey: connectorIdempotencyKey(workspaceId, platform, text, imageUrl),
            options: normalizedPostState.platformOptions?.[platform] || {},
          }),
        )
      }
    } catch (err) {
      logger.warn('Platform publish failed', { platform, error: err.message })
      errors.push({ platform, error: err.message })
    }
  }

  if (errors.length && !results.length) {
    return { ok: false, error: errors.map((e) => `${e.platform}: ${e.error}`).join('; ') }
  }

  return { ok: true, results, errors: errors.length ? errors : undefined }
}
