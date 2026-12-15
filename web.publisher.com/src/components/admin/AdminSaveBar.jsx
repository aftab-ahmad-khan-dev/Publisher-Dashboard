import { FOCUS_RING } from './adminUi'

/** Sticky save / discard strip for admin settings pages. */
export default function AdminSaveBar({ dirty, saving, onSave, onDiscard, status }) {
  return (
    <div className="saas-content-card flex flex-wrap items-center justify-between gap-3 p-3">
      <p className={`text-xs font-semibold ${dirty ? 'text-amber-800' : 'text-[#5a6b52]'}`} role="status">
        {status || (dirty ? 'Unsaved changes' : 'All changes saved')}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={onDiscard}
          className={`btn-secondary px-3 py-1.5 text-xs disabled:opacity-50 ${FOCUS_RING}`}
        >
          Discard
        </button>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={onSave}
          className={`btn-primary px-4 py-1.5 text-xs disabled:opacity-50 ${FOCUS_RING}`}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
