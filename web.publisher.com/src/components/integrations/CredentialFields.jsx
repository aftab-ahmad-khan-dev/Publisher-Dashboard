/**
 * Credential inputs shared by API Config and Connect.
 * Secret values are never shown: the server sends has* flags and a stored secret
 * shows as a placeholder. Leaving a secret blank keeps the stored value.
 */
import { useId } from 'react'

export function Field({ label, value, onChange, type = 'text', placeholder, className = '', help, id }) {
  const autoId = useId()
  const inputId = id || autoId
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-[10px] font-bold uppercase tracking-wider text-[#3a2424]">
          {label}
        </label>
        {help && /^https?:\/\//.test(help) ? (
          <a
            href={help}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-sm text-[9px] font-semibold text-[#3a2424] hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-[#6d0808]/60 focus-visible:ring-offset-1"
            title={`Where to get ${label}`}
          >
            Where to get it ↗
          </a>
        ) : null}
      </div>
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-premium w-full py-2 text-xs"
        autoComplete="off"
        spellCheck={false}
      />
      {help && !/^https?:\/\//.test(help) ? (
        <p className="mt-1 text-[10px] leading-relaxed text-[#3a2424]">{help}</p>
      ) : null}
    </div>
  )
}

export function SecretField({ label, value, onChange, hasStored, className = '', help, id }) {
  return (
    <Field
      id={id}
      label={label}
      value={value}
      onChange={onChange}
      type="password"
      placeholder={hasStored ? 'Saved. Leave blank to keep it' : 'Enter value'}
      className={className}
      help={help}
    />
  )
}
