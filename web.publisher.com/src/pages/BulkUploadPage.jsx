import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../contexts/AppDataContext'
import { DEFAULT_PLATFORMS } from '../lib/constants'
import {
  parseBulkContent,
  buildImageMap,
  assignImagesToPosts,
  computeScheduleDate,
  imageIndexFromFilename,
} from '../lib/bulkParse'
import PageHeader from '../components/PageHeader'
import PageShell, { PageBody, PageScroll, KpiRow, KpiCard } from '../components/PageShell'
import BulkPlatforms from '../components/bulk/BulkPlatforms'
import BulkSources from '../components/bulk/BulkSources'
import BulkQueuePanel from '../components/bulk/BulkQueuePanel'
import CommunityContentGuide from '../components/CommunityContentGuide'
import BulkFilesTable from '../components/bulk/BulkFilesTable'
import { BulkSavedQueue, BulkHistory } from '../components/bulk/BulkBatchLists'
import {
  fileTypeLabel,
  formatBytes,
  platformKeys,
  rowStatus,
  uploadCounts,
} from '../components/bulk/bulkModel'

const SAMPLE = `Post 1 (Day 1)
Your caption for day one goes here.

Post 2 (Day 2)
Second post body, hashtags and links welcome.

Post 3 (Day 3)
Third post content.`

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

function tomorrowIso() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

function whenLabel(startDate, dayNum) {
  return computeScheduleDate(startDate, dayNum).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function BulkUploadPage() {
  const app = useAppData()
  const [raw, setRaw] = useState('')
  const [imageFiles, setImageFiles] = useState([])
  const [startDate, setStartDate] = useState(tomorrowIso)
  const [platforms, setPlatforms] = useState({ ...DEFAULT_PLATFORMS })
  const [scheduling, setScheduling] = useState(false)
  const [pageTab, setPageTab] = useState('upload')
  const [settled, setSettled] = useState({ completed: 0, failed: 0 })

  const parsed = useMemo(() => {
    if (!raw.trim()) return []
    const posts = parseBulkContent(raw)
    return assignImagesToPosts(posts, buildImageMap(imageFiles))
  }, [raw, imageFiles])

  const enabledPlatforms = useMemo(
    () => Object.entries(platforms).filter(([, on]) => on).map(([key]) => key),
    [platforms],
  )

  const imageMapSummary = useMemo(() => {
    const map = buildImageMap(imageFiles)
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [imageFiles])

  const counts = uploadCounts({
    imageFiles,
    scheduling,
    uploadProgress: app.uploadProgress,
    settled,
  })

  const queueItems = useMemo(() => {
    if (parsed.length) {
      return parsed.map((post) => ({
        id: post.id,
        title: post.title,
        meta: `${whenLabel(startDate, post.dayNum)}${post.imageFile ? '' : ' | no image matched'}`,
        status: rowStatus({
          name: post.imageFile?.name,
          scheduling,
          uploadProgress: app.uploadProgress,
        }),
      }))
    }
    return imageFiles.map((file) => ({
      id: `${file.name}-${file.size}`,
      title: file.name,
      meta: formatBytes(file.size),
      status: rowStatus({ name: file.name, scheduling, uploadProgress: app.uploadProgress }),
    }))
  }, [parsed, imageFiles, startDate, scheduling, app.uploadProgress])

  const fileRows = useMemo(() => {
    const rows = imageFiles.map((file) => ({
      id: `file-${file.name}-${file.size}`,
      name: file.name,
      type: fileTypeLabel(file),
      size: formatBytes(file.size),
      platforms: enabledPlatforms,
      status: rowStatus({ name: file.name, scheduling, uploadProgress: app.uploadProgress }),
    }))
    for (const post of parsed) {
      if (post.imageFile) continue
      rows.push({
        id: post.id,
        name: post.title,
        type: 'Text',
        size: formatBytes(post.body?.length || 0),
        platforms: enabledPlatforms,
        status: rowStatus({ name: '', scheduling, uploadProgress: app.uploadProgress }),
      })
    }
    return rows
  }, [imageFiles, parsed, enabledPlatforms, scheduling, app.uploadProgress])

  const unmatchedCount =
    imageFiles.length > 0 && imageMapSummary.length < imageFiles.length
      ? imageFiles.filter((file) => imageIndexFromFilename(file.name) == null).length
      : 0

  const imageNote = imageMapSummary.length
    ? `Linked: ${imageMapSummary.map(([n, file]) => `Day ${n}: ${file.name}`).join(', ')}`
    : ''

  const togglePlatform = (key) => {
    setPlatforms((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const selectAll = () => {
    const keys = platformKeys()
    const allOn = keys.every((key) => platforms[key])
    const next = {}
    for (const key of keys) next[key] = !allOn
    setPlatforms(next)
  }

  const onRaw = (value) => {
    setRaw(value)
    setSettled({ completed: 0, failed: 0 })
  }

  const onFiles = (files) => {
    setImageFiles(files)
    setSettled({ completed: 0, failed: 0 })
  }

  const clearBatch = () => {
    setRaw('')
    setImageFiles([])
    setSettled({ completed: 0, failed: 0 })
  }

  const handleSchedule = useCallback(async () => {
    setScheduling(true)
    const result = await app.scheduleBulkPosts({
      posts: parsed,
      platforms: enabledPlatforms,
      startDate,
      timezone: TZ,
    })
    setScheduling(false)
    if (result?.ok) {
      const count = result.count ?? parsed.length
      setRaw('')
      setImageFiles([])
      setSettled({ completed: count, failed: 0 })
      setPageTab('queue')
    } else {
      setSettled({ completed: 0, failed: parsed.length || 1 })
    }
  }, [parsed, enabledPlatforms, startDate, app])

  const batchActive = parsed.length > 0 || imageFiles.length > 0
  const published = app.published || []
  const tabs = [
    { id: 'upload', label: 'Upload' },
    { id: 'queue', label: 'Queue', count: parsed.length },
    { id: 'history', label: 'History', count: published.length },
  ]

  const queuePanel = (
    <BulkQueuePanel
      items={queueItems}
      onClear={clearBatch}
      startDate={startDate}
      onStartDate={setStartDate}
      timezone={TZ}
      scheduling={scheduling}
      canSchedule={!scheduling && parsed.length > 0}
      scheduleLabel={`Schedule ${parsed.length || 0} post${parsed.length === 1 ? '' : 's'}`}
      onSchedule={handleSchedule}
      live={app.isLivePublishing()}
      guide={<CommunityContentGuide body={raw} platforms={platforms} />}
    />
  )

  return (
    <PageShell>
      <PageHeader
        title="Bulk Upload"
        subtitle="Upload images, paste posts, and schedule them to connected platforms."
        action={
          <Link to="/scheduled" className="btn-secondary px-3 py-1.5 text-xs">
            View queue
          </Link>
        }
      />

      <div className="mb-3 flex shrink-0">
        <div className="saas-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPageTab(tab.id)}
              className={`saas-tab ${pageTab === tab.id ? 'saas-tab--active' : ''}`}
            >
              {tab.label}
              {tab.count > 0 ? (
                <span className="ml-1.5 rounded-full bg-[#eeead7] px-1.5 py-0.5 text-[10px] font-bold text-[#6d0808]">
                  {tab.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Total files" value={counts.totalFiles} hint={`${parsed.length} parsed`} tone="accent" />
        <KpiCard
          label="Uploading"
          value={counts.uploading}
          hint={counts.uploading ? app.uploadProgress?.fileName || 'In progress' : 'Idle'}
        />
        <KpiCard label="Completed" value={counts.completed} tone="soft" />
        <KpiCard label="Failed" value={counts.failed} />
        <KpiCard label="Platforms selected" value={enabledPlatforms.length} />
      </KpiRow>

      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="space-y-3">
          {pageTab === 'upload' ? (
            <>
              <div className="bulk-workspace">
                <BulkSources
                  files={imageFiles}
                  onFiles={onFiles}
                  raw={raw}
                  onRaw={onRaw}
                  onSample={() => onRaw(SAMPLE)}
                  placeholder={SAMPLE}
                  imageNote={imageNote}
                  unmatchedCount={unmatchedCount}
                />
                <BulkPlatforms
                  platforms={platforms}
                  apiConfig={app.apiConfig}
                  onToggle={togglePlatform}
                  onSelectAll={selectAll}
                />
                {queuePanel}
              </div>
              <BulkFilesTable rows={fileRows} />
            </>
          ) : null}

          {pageTab === 'queue' ? (
            batchActive ? (
              <>
                {queuePanel}
                <BulkFilesTable rows={fileRows} />
              </>
            ) : (
              <BulkSavedQueue items={app.queue || []} completed={settled.completed} />
            )
          ) : null}

          {pageTab === 'history' ? <BulkHistory items={published} /> : null}
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}
