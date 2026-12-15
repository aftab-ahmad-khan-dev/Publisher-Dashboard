import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import BrandLogo from '../BrandLogo'

const NAV_LINKS = [
  ['Features', '/#features'],
  ["What's new", '/#whats-new'],
  ['Platforms', '/#platforms'],
  ['Products', '/products'],
  ['Pricing', '/pricing'],
  ['Reviews', '/#reviews'],
  ['FAQ', '/#faq'],
]

function linkActive(pathname, href) {
  if (href.startsWith('/#')) return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function MarketingNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const onHome = pathname === '/'

  return (
    <nav
      className={`sticky top-0 z-50 border-b backdrop-blur-xl ${
        onHome
          ? 'border-[#eeead7]/12 bg-[#2D0000]/78'
          : 'border-[#757D6F]/25 bg-[#eeead7]/92'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <BrandLogo className="h-8 w-8 shrink-0" />
          <span
            className={`font-display whitespace-nowrap text-base font-bold sm:text-lg ${
              onHome ? 'text-[#eeead7]' : 'text-[#2D0000]'
            }`}
          >
            Publisher Suite
          </span>
        </Link>

        <div className="hidden items-center gap-6 xl:gap-7 lg:flex">
          {NAV_LINKS.map(([label, href]) => {
            const active = linkActive(pathname, href) && !href.startsWith('/#')
            return (
              <Link
                key={label}
                to={href}
                className={`text-sm font-medium transition ${
                  onHome
                    ? active
                      ? 'text-white'
                      : 'text-[#eeead7]/75 hover:text-[#eeead7]'
                    : active
                      ? 'text-[#6D0808]'
                      : 'text-[#3a2424] hover:text-[#2D0000]'
                }`}
              >
                {label}
              </Link>
            )
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            to="/sign-in"
            className={`hidden text-sm font-medium sm:block ${
              onHome ? 'text-[#eeead7]/80 hover:text-[#eeead7]' : 'text-[#3a2424] hover:text-[#2D0000]'
            }`}
          >
            Sign in
          </Link>
          <Link
            to="/sign-up"
            aria-label="Get started free"
            className={`whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-bold transition sm:px-5 ${
              onHome
                ? 'bg-[#eeead7] text-[#2D0000] hover:bg-white'
                : 'bg-[#6D0808] text-[#EEEAD7] hover:bg-[#520606]'
            }`}
          >
            Get started free
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className={`rounded-lg p-2 lg:hidden ${
              onHome
                ? 'text-[#eeead7] ring-1 ring-[#eeead7]/25'
                : 'text-[#3a2424] ring-1 ring-[#757D6F]/30'
            }`}
            aria-label="Toggle menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeWidth={2} d={open ? 'M6 18 18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div
          className={`border-t px-5 py-3 lg:hidden ${
            onHome ? 'border-[#eeead7]/12 bg-[#2D0000]' : 'border-[#757D6F]/25'
          }`}
        >
          {NAV_LINKS.map(([label, href]) => {
            const active = linkActive(pathname, href) && !href.startsWith('/#')
            return (
              <Link
                key={label}
                to={href}
                onClick={() => setOpen(false)}
                className={`block py-2 text-sm font-medium ${
                  onHome
                    ? active
                      ? 'text-white'
                      : 'text-[#eeead7]/80 hover:text-[#eeead7]'
                    : active
                      ? 'text-[#6D0808]'
                      : 'text-[#3a2424] hover:text-[#2D0000]'
                }`}
              >
                {label}
              </Link>
            )
          })}
        </div>
      )}
    </nav>
  )
}
