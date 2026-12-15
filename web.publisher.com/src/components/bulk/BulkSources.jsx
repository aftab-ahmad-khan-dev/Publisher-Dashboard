import { useRef } from 'react'
import BulkImageDropzone from '../BulkImageDropzone'
import { ContentCard, SectionTitle } from '../PageShell'

export default function BulkSources({
  files,
  onFiles,
  raw,
  onRaw,
  onSample,
  placeholder,
  imageNote,
  unmatchedCount,
}) {
  const importRef = useRef(null)

  const onImport = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const text = await file.text()
    onRaw(text)
  }

  return (
    <div className="space-y-3">
      <ContentCard>
        <SectionTitle
          title="Drop images"
          description="Match files by number in the name (1.jpg, 2.png, post-3.webp)"
        />
        <BulkImageDropzone files={files} onChange={onFiles} />
        {imageNote ? <p className="mt-2 text-[11px] text-[#3a2424]">{imageNote}</p> : null}
        {unmatchedCount > 0 ? (
          <p className="mt-1 text-[11px] text-amber-800">
            {unmatchedCount} file{unmatchedCount === 1 ? '' : 's'} need numeric names.
          </p>
        ) : null}
      </ContentCard>

      <ContentCard>
        <SectionTitle
          title="Content"
          description="Paste posts or CSV text. One block per post."
          action={
            <span className="flex items-center gap-3">
              <button
                type="button"
                className="text-[11px] font-semibold text-[#6d0808] hover:underline"
                onClick={() => importRef.current?.click()}
              >
                Import text
              </button>
              <button
                type="button"
                className="text-[11px] font-semibold text-[#6d0808] hover:underline"
                onClick={onSample}
              >
                Load sample
              </button>
            </span>
          }
        />
        <input
          ref={importRef}
          type="file"
          accept=".txt,.csv,.tsv,text/plain,text/csv"
          className="hidden"
          onChange={onImport}
        />
        <textarea
          value={raw}
          onChange={(e) => onRaw(e.target.value)}
          placeholder={placeholder}
          rows={8}
          className="input-premium mt-2 w-full resize-y font-mono text-xs"
        />
      </ContentCard>
    </div>
  )
}
