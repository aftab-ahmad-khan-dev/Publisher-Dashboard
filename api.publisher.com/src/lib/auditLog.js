import { AuditLog } from '../models/AuditLog.js'
import { logger } from './logger.js'

const META_VALUE_MAX = 80

/**
 * Keep only short scalar metadata (counts, ids). Callers must never pass setting values;
 * this is a second guard so a long secret-looking string cannot slip into the log.
 */
function safeMeta(meta) {
  if (!meta || typeof meta !== 'object') return {}
  const out = {}
  for (const [k, v] of Object.entries(meta)) {
    if (typeof v === 'number' || typeof v === 'boolean') out[k] = v
    else if (typeof v === 'string' && v.length <= META_VALUE_MAX) out[k] = v
    else if (Array.isArray(v) && v.every((x) => typeof x === 'string' && x.length <= 32)) {
      out[k] = v.slice(0, 20)
    }
  }
  return out
}

/** Record an admin action. Failures are logged, never thrown (the change itself already happened). */
export async function recordAudit({ actor = '', action, target = '', meta } = {}) {
  try {
    await AuditLog.create({
      actor: String(actor || '').slice(0, 200),
      action: String(action || '').slice(0, 100),
      target: String(target || '').slice(0, 100),
      meta: safeMeta(meta),
    })
  } catch (err) {
    logger.error('Audit log write failed', { action, target, error: err.message })
  }
}

export async function listAudit({ limit = 100 } = {}) {
  const n = Math.min(Math.max(Number(limit) || 100, 1), 200)
  const rows = await AuditLog.find({}).sort({ createdAt: -1 }).limit(n).lean()
  return rows.map((r) => ({
    id: String(r._id),
    actor: r.actor || '',
    action: r.action,
    target: r.target || '',
    meta: r.meta || {},
    createdAt: r.createdAt,
  }))
}
