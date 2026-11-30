import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Globe,
  Home,
  Mic,
  Receipt,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { LANGUAGES } from '../lib/constants'
import { cn } from '../lib/cn'
import { customerLedger, totalOutstanding } from '../lib/analytics'
import { formatDateLong, formatINR, initials } from '../lib/format'
import type { LanguageCode } from '../types'
import { useStore } from '../state/store'
import Logo from './Logo'

const NAV = [
  { to: '/', label: 'Home', sub: 'Dashboard', icon: Home, end: true },
  { to: '/voice', label: 'Voice', sub: 'Voice Assistant', icon: Mic, end: false },
  { to: '/transactions', label: 'Billing', sub: 'Transactions', icon: Receipt, end: false },
  { to: '/khata', label: 'Khata', sub: 'Udhaar Manager', icon: Users, end: false },
  { to: '/settings', label: 'More', sub: 'Settings', icon: Settings, end: false },
]

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/voice': 'Voice Assistant',
  '/transactions': 'Transactions',
  '/khata': 'Udhaar Manager',
  '/settings': 'Settings',
}

function LanguageSelect() {
  const { data, updateSettings } = useStore()
  return (
    <label className="relative hidden items-center gap-1.5 rounded-xl border border-line bg-white py-2 pl-2.5 pr-6 text-xs font-semibold text-ink shadow-sm sm:inline-flex">
      <Globe className="h-4 w-4 text-brand-700" aria-hidden="true" />
      <span className="sr-only">Voice language</span>
      <select
        value={data.settings.language}
        onChange={(event) => updateSettings({ language: event.target.value as LanguageCode })}
        className="cursor-pointer appearance-none bg-transparent pr-1 text-xs font-semibold outline-none"
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" aria-hidden="true" />
    </label>
  )
}

function NotificationBell({ ledgers }: { ledgers: ReturnType<typeof customerLedger> }) {
  const [open, setOpen] = useState(false)
  const debtors = useMemo(
    () => ledgers.filter((ledger) => ledger.balance > 0).sort((a, b) => b.balance - a.balance),
    [ledgers],
  )
  const outstanding = totalOutstanding(ledgers)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={
          debtors.length > 0
            ? `Notifications: ${debtors.length} customers have pending udhaar`
            : 'Notifications: no pending udhaar'
        }
        className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink shadow-sm transition hover:bg-brand-50"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {debtors.length > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-white" />
        )}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="animate-fade-up absolute right-0 z-40 mt-2 w-[290px] rounded-2xl border border-line bg-white p-3 shadow-lift">
            <p className="px-1 text-xs font-bold uppercase tracking-wide text-muted">Udhaar reminders</p>
            {debtors.length === 0 ? (
              <p className="mt-2 rounded-xl bg-brand-50 px-3 py-3 text-sm text-brand-900">
                No pending udhaar. Every khata is settled.
              </p>
            ) : (
              <>
                <ul className="mt-1 divide-y divide-line/70">
                  {debtors.slice(0, 3).map((ledger) => (
                    <li key={ledger.customer.id} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="truncate text-sm font-semibold text-ink">{ledger.customer.name}</span>
                      <span className="shrink-0 text-sm font-bold text-accent-dark">
                        {formatINR(ledger.balance)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-1 flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-900">
                  <span>Total pending</span>
                  <span>{formatINR(outstanding)}</span>
                </div>
                <Link
                  to="/khata"
                  onClick={() => setOpen(false)}
                  className="mt-2 block rounded-xl px-3 py-2 text-center text-sm font-bold text-brand-700 transition hover:bg-brand-50"
                >
                  Open Khata
                </Link>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default function Layout() {
  const { data } = useStore()
  const location = useLocation()
  const ledgers = useMemo(
    () => customerLedger(data.customers, data.transactions),
    [data.customers, data.transactions],
  )
  const outstanding = totalOutstanding(ledgers)

  useEffect(() => {
    document.title = `${PAGE_TITLES[location.pathname] ?? 'DukaanVoice'} · DukaanVoice`
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-page bg-[radial-gradient(1100px_520px_at_18%_-12%,#D1FAE5_0%,rgba(245,251,247,0)_62%)]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col border-r border-line bg-white/85 px-4 py-5 backdrop-blur-xl lg:flex">
        <Logo />
        <Link to="/voice" className="btn-primary mt-5 w-full shadow-emerald-900/20">
          <Mic className="h-4 w-4" aria-hidden="true" />
          Speak a transaction
        </Link>
        <nav aria-label="Main" className="mt-5 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-2xl px-3 py-2.5 transition',
                    isActive
                      ? 'bg-brand-900 text-white shadow-lg shadow-emerald-950/15'
                      : 'text-ink/75 hover:bg-brand-50 hover:text-brand-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'grid h-8 w-8 place-items-center rounded-xl',
                        isActive ? 'bg-white/15 text-white' : 'bg-brand-50 text-brand-700',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-bold leading-tight">{item.label}</span>
                      <span
                        className={cn(
                          'block text-[10.5px] leading-tight',
                          isActive ? 'text-brand-100/80' : 'text-muted',
                        )}
                      >
                        {item.sub}
                      </span>
                    </span>
                    {item.to === '/voice' && !isActive && (
                      <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto space-y-3 pt-4">
          <div className="rounded-2xl bg-gradient-to-br from-brand-900 to-brand-700 p-3.5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-100/80">
              Udhaar pending
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums">{formatINR(outstanding)}</p>
            <Link
              to="/khata"
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-accent transition hover:text-white"
            >
              Manage khata
              <ChevronDown className="h-3 w-3 -rotate-90" aria-hidden="true" />
            </Link>
          </div>
          <p className="flex items-start gap-1.5 px-1 text-[10.5px] leading-snug text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
            Saved privately in this browser. No account needed.
          </p>
        </div>
      </aside>

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-page/85 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
            <Logo compact className="lg:hidden" />
            <div className="hidden lg:block">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Shop</p>
              <p className="text-sm font-bold text-ink">{data.settings.shopName}</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden text-xs font-medium text-muted xl:block">
                {formatDateLong(new Date())}
              </span>
              <LanguageSelect />
              <NotificationBell ledgers={ledgers} />
              <Link
                to="/settings"
                aria-label="Open shop settings"
                className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-900 to-brand-700 text-xs font-extrabold text-white shadow-sm"
              >
                {initials(data.settings.ownerName || 'Dukaan')}
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="mx-auto max-w-md px-3" style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))' }}>
          <div className="flex items-end justify-between rounded-[26px] border border-line bg-white/95 px-2 py-2 shadow-[0_-10px_34px_-16px_rgba(6,78,59,0.35)] backdrop-blur-xl">
            {NAV.map((item) => {
              const Icon = item.icon
              if (item.to === '/voice') {
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    aria-label="Voice Assistant"
                    className="group -mt-7 flex w-[68px] flex-col items-center gap-1"
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'grid h-14 w-14 place-items-center rounded-full text-white shadow-lg shadow-emerald-900/30 ring-4 ring-white transition',
                            isActive
                              ? 'bg-gradient-to-br from-emerald-500 via-brand-700 to-brand-900'
                              : 'bg-gradient-to-br from-brand-900 to-brand-700',
                          )}
                        >
                          <Mic className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span
                          className={cn(
                            'text-[10px] font-bold',
                            isActive ? 'text-brand-900' : 'text-muted',
                          )}
                        >
                          Voice
                        </span>
                      </>
                    )}
                  </NavLink>
                )
              }
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className="flex min-h-[52px] w-[60px] flex-col items-center justify-center gap-1 rounded-2xl"
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'grid h-8 w-9 place-items-center rounded-xl transition',
                          isActive ? 'bg-brand-100 text-brand-900' : 'text-muted',
                        )}
                      >
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span
                        className={cn(
                          'text-[10px] font-semibold',
                          isActive ? 'text-brand-900' : 'text-muted',
                        )}
                      >
                        {item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        </div>
      </nav>
    </div>
  )
}
