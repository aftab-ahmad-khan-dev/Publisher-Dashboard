import { PLATFORM_META } from '../../lib/constants'
import { getConnectionSummary } from '../../lib/connections'

const READY_KEY = {
  instagram: 'metaReady',
  facebook: 'metaReady',
  linkedin: 'linkedInPublish',
  reddit: 'redditReady',
  quora: 'quoraReady',
  pinterest: 'pinterestReady',
  threads: 'threadsReady',
  gmail: 'gmailReady',
}

export function platformKeys() {
  return Object.keys(PLATFORM_META).filter((key) => key !== 'gmail')
}

export function isPlatformConnected(key, apiConfig) {
  const summary = getConnectionSummary(apiConfig || {})
  if (key === 'linkedin') return Boolean(summary.linkedInPublish || summary.linkedInReady)
  const flag = READY_KEY[key]
  return flag ? Boolean(summary[flag]) : false
}

export function formatBytes(n) {
  const size = Number(n) || 0
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function fileTypeLabel(file) {
  const t = String(file?.type || '').toLowerCase()
  if (t.includes('png')) return 'PNG'
  if (t.includes('jpeg') || t.includes('jpg')) return 'JPG'
  if (t.includes('webp')) return 'WEBP'
  if (t.includes('gif')) return 'GIF'
  return 'File'
}

export function uploadCounts({ imageFiles, scheduling, uploadProgress, settled }) {
  const phase = uploadProgress?.phase
  const movingFiles = phase === 'compress' || phase === 'upload' || (scheduling && !phase)
  const uploading = scheduling && phase !== 'schedule' && movingFiles && imageFiles?.length ? 1 : 0
  return {
    totalFiles: imageFiles?.length || 0,
    uploading,
    completed: scheduling ? 0 : settled?.completed || 0,
    failed: settled?.failed || 0,
  }
}

/** Status for one file or post while the current batch is prepared or sent. */
export function rowStatus({ name, scheduling, uploadProgress }) {
  const phase = uploadProgress?.phase
  const active =
    scheduling &&
    uploadProgress?.fileName &&
    name &&
    uploadProgress.fileName === name &&
    (phase === 'compress' || phase === 'upload')
  if (active) {
    return { label: 'Uploading', tone: 'warn', percent: uploadProgress.percent ?? 0 }
  }
  if (scheduling && phase === 'schedule') {
    return { label: 'Scheduling', tone: 'accent', percent: uploadProgress.percent ?? 0 }
  }
  if (scheduling) return { label: 'Waiting', tone: 'muted', percent: null }
  return { label: 'Queued', tone: 'accent', percent: null }
}
