import { ContentCard, SectionTitle } from '../PageShell'
import { PLAN_META } from '../../lib/plans'
import { whatsappSupportUrl } from '../../data/billing'
import { FOCUS_RING } from '../admin/adminUi'

/**
 * Bank-transfer plan pick + receipt upload (Design payment-methods strip).
 */
export default function BillingPayPanel({
  planRequested,
  onPlanChange,
  banks,
  banksLoaded,
  bankMethod,
  onBankChange,
  selectedBank,
  onCopy,
  receiptPreview,
  uploading,
  onReceiptFile,
  note,
  onNoteChange,
  submitting,
  onSubmit,
}) {
  return (
    <div className="space-y-4">
      <ContentCard>
        <SectionTitle title="Select plan" description="Transfer the matching amount, then upload your receipt" />
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {['starter', 'growth', 'pro'].map((id) => {
            const t = PLAN_META[id]
            const active = planRequested === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => onPlanChange(id)}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-[#6d0808]/40 bg-[#6d0808]/[0.05] ring-1 ring-[#6d0808]/25'
                    : 'border-[#757D6F]/20 bg-white hover:border-[#6d0808]/25'
                } ${FOCUS_RING}`}
              >
                <p className="text-base font-bold text-[#2D0000]">{t.name}</p>
                <p className="mt-1 text-2xl font-extrabold text-[#2D0000]">
                  ${Number(t.price).toFixed(2)}
                  <span className="text-sm font-medium text-[#3a2424]">/mo</span>
                </p>
                <p className="mt-2 text-xs text-[#3a2424]">{t.blurb}</p>
              </button>
            )
          })}
        </div>
      </ContentCard>

      <ContentCard>
        <SectionTitle title="Pay by bank transfer" description="Send to one of these accounts" />
        {banksLoaded && banks.length === 0 ? (
          <p role="status" className="mt-3 text-sm text-[#3a2424]">
            Payment details are unavailable right now. Please{' '}
            <a
              href={whatsappSupportUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-semibold text-[#6d0808] underline ${FOCUS_RING}`}
            >
              contact support
            </a>{' '}
            to get them.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {banks.map((bank) => (
              <button
                key={bank.id}
                type="button"
                onClick={() => onBankChange(bank.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  bankMethod === bank.id
                    ? 'border-[#6d0808]/40 bg-[#6d0808]/[0.05] ring-1 ring-[#6d0808]/25'
                    : 'border-[#757D6F]/20 bg-white hover:border-[#6d0808]/25'
                } ${FOCUS_RING}`}
              >
                <p className="font-semibold text-[#2D0000]">{bank.name}</p>
                <p className="mt-1 text-xs text-[#3a2424]">{bank.accountTitle}</p>
                <p className="mt-2 font-mono text-sm text-[#2D0000]">{bank.accountNumber}</p>
                {bank.iban ? (
                  <p className="mt-1 break-all font-mono text-[11px] text-[#3a2424]">{bank.iban}</p>
                ) : null}
                {bank.branch ? <p className="mt-1 text-[11px] text-[#3a2424]">{bank.branch}</p> : null}
              </button>
            ))}
          </div>
        )}
        {selectedBank ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onCopy(selectedBank.accountNumber)}
              className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}
            >
              Copy account number
            </button>
            {selectedBank.iban ? (
              <button
                type="button"
                onClick={() => onCopy(selectedBank.iban)}
                className={`btn-secondary px-3 py-1.5 text-xs ${FOCUS_RING}`}
              >
                Copy IBAN
              </button>
            ) : null}
          </div>
        ) : null}
      </ContentCard>

      <ContentCard>
        <SectionTitle title="Upload receipt" description="Screenshot or photo of your transfer (JPG/PNG/PDF)" />
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#757D6F]/35 bg-[#eeead7]/40 px-4 py-8 text-center hover:border-[#6d0808]/40">
          <input
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => onReceiptFile(e.target.files?.[0])}
          />
          {receiptPreview ? (
            <img src={receiptPreview} alt="Receipt preview" className="max-h-48 rounded-lg object-contain" />
          ) : (
            <span className="text-sm text-[#3a2424]">{uploading ? 'Uploading…' : 'Click to choose receipt image'}</span>
          )}
        </label>
        <textarea
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Optional note (transaction ID, sender name…)"
          rows={2}
          className="saas-input mt-4 w-full resize-none"
        />
        <button
          type="button"
          disabled={submitting || uploading}
          onClick={onSubmit}
          className={`btn-primary mt-4 px-6 py-2.5 text-sm disabled:opacity-50 ${FOCUS_RING}`}
        >
          {submitting ? 'Submitting…' : 'Submit for activation'}
        </button>
      </ContentCard>
    </div>
  )
}
