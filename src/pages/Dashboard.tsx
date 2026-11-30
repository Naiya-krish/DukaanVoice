import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChevronRight,
  IndianRupee,
  Lightbulb,
  Mic,
  Plus,
  Receipt,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  CartesianGrid,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '../components/StatCard'
import LanguagePills from '../components/LanguagePills'
import TransactionRow from '../components/TransactionRow'
import EmptyState from '../components/EmptyState'
import {
  customerLedger,
  customerNameFor,
  dailySeries,
  sortedByNewest,
  summarize,
  totalsForDay,
} from '../lib/analytics'
import { addDays, dayKey, formatCompactINR, formatDateWithWeekday, formatINR, initials } from '../lib/format'
import { useStore } from '../state/store'
import type { LanguageCode } from '../types'

const GREETING: Record<LanguageCode, string> = {
  'bn-IN': 'নমস্কার',
  'hi-IN': 'नमस्ते',
  'en-IN': 'Hello',
}

const FEATURES = [
  {
    title: 'Voice Billing',
    description: 'Record sales by speaking, no typing needed.',
    to: '/voice',
    icon: Mic,
    wrap: 'bg-emerald-50 text-emerald-700',
    ring: 'hover:border-emerald-200',
  },
  {
    title: 'Expense Manager',
    description: 'Track every rupee spent on the shop.',
    to: '/transactions?type=expense',
    icon: Receipt,
    wrap: 'bg-orange-50 text-orange-700',
    ring: 'hover:border-orange-200',
  },
  {
    title: 'Khata Ledger',
    description: 'Udhaar, repayments and customer balances.',
    to: '/khata',
    icon: BookOpen,
    wrap: 'bg-amber-50 text-amber-700',
    ring: 'hover:border-amber-200',
  },
  {
    title: 'Business Insights',
    description: 'See sales and expenses side by side.',
    to: '#insights',
    icon: Lightbulb,
    wrap: 'bg-teal-50 text-teal-700',
    ring: 'hover:border-teal-200',
  },
  {
    title: 'Transaction History',
    description: 'Review, correct and delete any entry.',
    to: '/transactions',
    icon: BarChart3,
    wrap: 'bg-brand-50 text-brand-800',
    ring: 'hover:border-brand-200',
  },
]

export default function Dashboard() {
  const { data, updateSettings } = useStore()
  const [range, setRange] = useState<7 | 30>(7)

  const { settings, transactions, customers } = data
  const summary = useMemo(() => summarize(customers, transactions), [customers, transactions])
  const today = useMemo(() => totalsForDay(transactions, dayKey(new Date())), [transactions])
  const yesterday = useMemo(
    () => totalsForDay(transactions, dayKey(addDays(new Date(), -1))),
    [transactions],
  )
  const ledgers = useMemo(() => customerLedger(customers, transactions), [customers, transactions])
  const debtors = useMemo(
    () => ledgers.filter((ledger) => ledger.balance > 0).sort((a, b) => b.balance - a.balance),
    [ledgers],
  )
  const recent = useMemo(() => sortedByNewest(transactions).slice(0, 5), [transactions])
  const series = useMemo(() => dailySeries(transactions, range), [transactions, range])
  const hasChartData = series.some((point) => point.sales > 0 || point.expenses > 0)

  const growth =
    yesterday.sales > 0 && today.sales > 0
      ? Math.round(((today.sales - yesterday.sales) / yesterday.sales) * 100)
      : null

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
            {formatDateWithWeekday(new Date())}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-[32px]">
            {GREETING[settings.language]}, {settings.ownerName || 'shopkeeper'} 👋
          </h1>
          <p className="mt-1 text-sm text-muted">
            {settings.shopName} · Manage your business. Just speak.
          </p>
          <div className="mt-3 sm:hidden">
            <LanguagePills
              value={settings.language}
              onChange={(code) => updateSettings({ language: code })}
              size="sm"
            />
          </div>
        </div>
        <Link to="/voice" className="btn-dark w-full sm:w-auto">
          <Mic className="h-4 w-4" aria-hidden="true" />
          Speak a transaction
        </Link>
      </div>

      <section
        aria-labelledby="today-sales-heading"
        className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 p-5 text-white shadow-xl shadow-emerald-950/20 sm:p-7"
      >
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p id="today-sales-heading" className="text-sm font-semibold text-brand-100/90">
                Today&apos;s sales
              </p>
              <p className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">
                {formatINR(today.sales)}
              </p>
              <p className="mt-2 text-[13px] text-brand-50/75">
                {today.salesCount} {today.salesCount === 1 ? 'bill' : 'bills'} · {today.count}{' '}
                {today.count === 1 ? 'transaction' : 'transactions'} recorded today
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-brand-50 ring-1 ring-inset ring-white/20">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Live from your records
            </span>
          </div>

          {growth !== null && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ring-white/15">
              {growth >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
              )}
              <span className={growth >= 0 ? 'text-emerald-200' : 'text-orange-200'}>
                {growth >= 0 ? '+' : ''}
                {growth}%
              </span>
              <span className="font-normal text-brand-100/80">vs yesterday ({formatINR(yesterday.sales)})</span>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Link
              to="/voice"
              className="btn bg-white text-brand-900 shadow-lg shadow-emerald-950/20 hover:bg-brand-50"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              Record by voice
            </Link>
            <Link
              to="/transactions"
              className="btn bg-white/10 text-white ring-1 ring-inset ring-white/25 hover:bg-white/15"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add entry
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Today's expenses"
          value={formatINR(today.expenses)}
          caption="Money paid out for the shop today"
          icon={Receipt}
          tone="orange"
          to="/transactions?type=expense"
        />
        <StatCard
          label="Sales − recorded expenses"
          value={formatINR(today.net)}
          caption="Not accounting profit — only recorded sales and expenses"
          icon={IndianRupee}
          tone="emerald"
        />
        <StatCard
          label="Udhaar pending"
          value={formatINR(summary.totalOutstanding)}
          caption={`${summary.debtorCount} ${summary.debtorCount === 1 ? 'customer has' : 'customers have'} a balance`}
          icon={Users}
          tone="amber"
          to="/khata"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="card p-4 sm:p-5" aria-labelledby="chart-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="chart-heading" className="section-title">
                Sales &amp; expenses
              </h2>
              <p className="subtle">Recorded entries, day by day</p>
            </div>
            <div className="inline-flex rounded-xl border border-line bg-page p-1" role="group" aria-label="Chart range">
              {[7, 30].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRange(days as 7 | 30)}
                  aria-pressed={range === days}
                  className={
                    range === days
                      ? 'rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-900 shadow-sm'
                      : 'rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:text-brand-900'
                  }
                >
                  {days} days
                </button>
              ))}
            </div>
          </div>

          {hasChartData ? (
            <>
              <div className="mt-4 h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} barGap={4} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#E5EDE8" strokeDasharray="4 6" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      interval={range === 30 ? 4 : 0}
                      tick={{ fill: '#718096', fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={54}
                      tick={{ fill: '#718096', fontSize: 11 }}
                      tickFormatter={(value) => formatCompactINR(Number(value))}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(5, 150, 105, 0.06)' }}
                      formatter={(value) => formatINR(Number(value))}
                      contentStyle={{
                        borderRadius: 16,
                        border: '1px solid #E5EDE8',
                        boxShadow: '0 18px 40px -28px rgba(6,78,59,0.45)',
                        fontSize: 12,
                        fontFamily: 'inherit',
                      }}
                    />
                    <Bar dataKey="sales" name="Sales" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={range === 30 ? 10 : 26} />
                    <Bar dataKey="expenses" name="Expenses" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={range === 30 ? 10 : 26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-700" aria-hidden="true" />
                  Sales
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                  Expenses
                </span>
              </div>
            </>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No entries in this period"
                description="Speak a sale or add a transaction and it will appear on this chart immediately."
                action={
                  <Link to="/voice" className="btn-primary">
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    Speak a sale
                  </Link>
                }
              />
            </div>
          )}
        </section>

        <section id="insights" className="card p-4 sm:p-5" aria-labelledby="insights-heading">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-100 text-brand-800">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="insights-heading" className="section-title">
                Business insights
              </h2>
              <p className="subtle">Last 7 days</p>
            </div>
          </div>

          <dl className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-2xl bg-brand-50/70 px-3.5 py-3">
              <dt className="flex items-center gap-2 text-sm font-semibold text-ink/80">
                <ArrowUpRight className="h-4 w-4 text-brand-700" aria-hidden="true" />
                Sales
              </dt>
              <dd className="text-[15px] font-extrabold tabular-nums text-brand-800">
                {formatINR(summary.weekSales)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-orange-50/70 px-3.5 py-3">
              <dt className="flex items-center gap-2 text-sm font-semibold text-ink/80">
                <ArrowDownRight className="h-4 w-4 text-orange-600" aria-hidden="true" />
                Expenses
              </dt>
              <dd className="text-[15px] font-extrabold tabular-nums text-accent-dark">
                {formatINR(summary.weekExpenses)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-white px-3.5 py-3 ring-1 ring-line">
              <dt className="text-sm font-semibold text-ink/80">Sales − expenses</dt>
              <dd className="text-[15px] font-extrabold tabular-nums text-ink">{formatINR(summary.weekNet)}</dd>
            </div>
          </dl>

          <div className="mt-3 rounded-2xl border border-line bg-page px-3.5 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink/80">Udhaar pending</p>
              <p className="text-sm font-extrabold tabular-nums text-accent-dark">
                {formatINR(summary.totalOutstanding)}
              </p>
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-muted">
              {summary.debtors.length > 0
                ? `Highest: ${summary.debtors[0].name} · ${formatINR(summary.debtors[0].balance)}`
                : 'All customer khatas are settled.'}
            </p>
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-muted">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
            &ldquo;Sales − expenses&rdquo; only uses the entries you recorded. It is not accounting profit.
          </p>
          <Link
            to="/transactions"
            className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-700 transition hover:text-brand-900"
          >
            Review all entries
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>

      <section aria-labelledby="features-heading">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 id="features-heading" className="section-title">
              Everything your dukaan needs
            </h2>
            <p className="subtle">Five quick ways to keep the day&apos;s accounts straight</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            const className =
              'card group flex flex-col gap-2.5 p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift ' +
              feature.ring
            if (feature.to.startsWith('#')) {
              return (
                <a key={feature.title} href={feature.to} className={className}>
                  <span className={'grid h-10 w-10 place-items-center rounded-xl transition group-hover:scale-105 ' + feature.wrap}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold leading-tight text-ink">{feature.title}</span>
                  <span className="text-[11.5px] leading-snug text-muted">{feature.description}</span>
                </a>
              )
            }
            return (
              <Link key={feature.title} to={feature.to} className={className}>
                <span className={'grid h-10 w-10 place-items-center rounded-xl transition group-hover:scale-105 ' + feature.wrap}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold leading-tight text-ink">{feature.title}</span>
                <span className="text-[11.5px] leading-snug text-muted">{feature.description}</span>
              </Link>
            )
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="card p-4 sm:p-5" aria-labelledby="recent-heading">
          <div className="flex items-center justify-between gap-2">
            <h2 id="recent-heading" className="section-title">
              Recent activity
            </h2>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 transition hover:text-brand-900"
            >
              See all
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="mt-3">
              <EmptyState
                title="No transactions yet"
                description="Your recent sales, expenses and udhaar will appear here."
                action={
                  <Link to="/voice" className="btn-primary">
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    Record your first entry
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {recent.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  customerName={customerNameFor(transaction, customers)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="card p-4 sm:p-5" aria-labelledby="debtors-heading">
          <div className="flex items-center justify-between gap-2">
            <h2 id="debtors-heading" className="section-title">
              Who owes you
            </h2>
            <Link
              to="/khata"
              className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 transition hover:text-brand-900"
            >
              Khata
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {debtors.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-brand-50 px-3.5 py-4 text-sm text-brand-900">
              No pending udhaar. Every customer has settled their khata.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {debtors.slice(0, 3).map((ledger) => (
                <li
                  key={ledger.customer.id}
                  className="flex items-center gap-3 rounded-2xl border border-line/80 px-3 py-2.5"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-900">
                    {initials(ledger.customer.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{ledger.customer.name}</span>
                    <span className="block text-[11px] text-muted">
                      {ledger.entryCount} {ledger.entryCount === 1 ? 'entry' : 'entries'}
                    </span>
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-accent-dark">
                    {formatINR(ledger.balance)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/khata" className="btn-secondary mt-3 w-full">
            Open Udhaar Manager
          </Link>
        </section>
      </div>
    </div>
  )
}
