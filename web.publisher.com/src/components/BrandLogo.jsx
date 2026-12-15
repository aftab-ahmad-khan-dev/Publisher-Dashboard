/** Brand mark — cream corners clipped into a maroon tile. */
export default function BrandLogo({ className = 'h-10 w-10' }) {
  return (
    <span className={`brand-logo-clip ${className}`} aria-hidden="true">
      <img
        src="/brand-mark.png"
        alt=""
        width={40}
        height={40}
        decoding="async"
        className="brand-logo-clip__img"
        draggable={false}
      />
    </span>
  )
}
