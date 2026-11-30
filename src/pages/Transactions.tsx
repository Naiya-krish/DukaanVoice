import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Mic, Plus, Search } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import TransactionRow from '../components/TransactionRow'
import TransactionForm from '../components/TransactionForm'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { TYPE_META } from '../lib/constants'
import { cn } from '../lib/cn'
import { customerNameFor, sortedByNewest, totalsForDay } from '../lib/analytics'
import { dayKey, dayLabel, formatINR } from '../lib/format'
import { draftFromTransaction } from '../lib/transactions'
import { useStore } from '../state/store'
import type { Transaction } from '../types'

type FilterKey = 'all' | 'sale' | 'expense' | 'ledger'

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'sale', label: 'Sales' },
  { key: 'expense', label: 'Expenses' },
  { key: 'ledger', label: 'Udhaar' },
]

function normalizeFilter(value: string | null): FilterKey {
  if (value === 'sale' || value === 'expense') return value
  if (value === 'credit' || value === 'repayment' || value === 'ledger') return 'ledger'
  return 'all'
}

export default function Transactions() {
  const { data, deleteTransaction } = useStore()
  const { transactions, customers } = data
  const [params, setParams] = useSearchParams()
  const filter = normalizeFilter(params.get('type'))
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const setFilter = (next: FilterKey) => {
    const nextParams = new URLSearchParams(params)
    if (next === 'all') nextParams.delete('type')
    else nextParams.set('type', next)
    setParams(nextParams, { replace: true })
  }

  const counts = useMemo(() => {
    const base = { all: transactions.length, sale: 0, expense: 0, ledger: 0 }
    for (const transaction of transactions) {
      if (transaction.type === 'sale') base.sale += 1
      if (transaction.type === 'expense') base.expense += 1
      if (transaction.type === 'credit' || transaction.type === 'repayment') base.ledger += 1
    }
    return base
  }, [transactions])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return sortedByNewest(transactions).filter((transaction) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'ledger'
            ? transaction.type === 'credit' || transaction.type === 'repayment'
            : transaction.type === filter
      if (!matchesFilter) return false
      if (!query) return true
      const customerName = customerNameFor(transaction, customers) ?? ''
      const meta = TYPE_META[transaction.type]
      return [transaction.description, customerName, meta.label, String(transaction.amount), transaction.rawText ?? '']
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [transactions, customers, filter, search])

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const transaction of filtered) {
      const key = dayKey(transaction.date)
      const bucket = map.get(key) ?? []
      bucket.push(transaction)
      map.set(key, bucket)
    }
    return Array.from(map.entries()).map(([key, items]) => ({
      key,
      label: dayLabel(key),
      items,
      totals: totalsForDay(items, key),
    }))
  }, [filtered])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transactions"
        subtitle="Every sale, expense and udhaar entry. Fix a mistake by editing or deleting it — balances update instantly."
        actions={
          <>
            <Link to="/voice" className="btn-secondary">
              <Mic className="h-4 w-4" aria-hidden="true" />
              Speak
            </Link>
            <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add transaction
            </button>
          </>
        }
      />

      <section className="card p-3.5 sm:p-4" aria-label="Filters and search">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by note, customer or amount"
              aria-label="Search transactions"
              className="field pl-10"
            />
          </div>
          <p className="text-xs font-semibold text-muted sm:text-right">
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="Filter transactions">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={filter === item.key}
              className={cn(
                'flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition',
                filter === item.key
                  ? 'border-brand-900 bg-brand-900 text-white shadow-sm'
                  : 'border-line bg-white text-muted hover:border-brand-200 hover:text-brand-900',
              )}
            >
              {item.label}
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px]',
                  filter === item.key ? 'bg-white/20 text-white' : 'bg-page text-muted',
                )}
              >
                {counts[item.key]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          title={transactions.length === 0 ? 'No transactions yet' : 'Nothing matches this search'}
          description={
            transactions.length === 0
              ? 'Record your first sale by voice, or add an entry manually.'
              : 'Try a different filter or clear the search to see all entries.'
          }
          action={
            transactions.length === 0 ? (
              <Link to="/voice" className="btn-primary">
                <Mic className="h-4 w-4" aria-hidden="true" />
                Record by voice
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setFilter('all')
                }}
                className="btn-secondary"
              >
                Clear filters
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-sm font-extrabold text-ink">{group.label}</h2>
                <p className="text-[11px] font-semibold text-muted">
                  {group.totals.sales > 0 && <span className="text-brand-700">Sales {formatINR(group.totals.sales)}</span>}
                  {group.totals.sales > 0 && group.totals.expenses > 0 && <span> · </span>}
                  {group.totals.expenses > 0 && (
                    <span className="text-accent-dark">Expenses {formatINR(group.totals.expenses)}</span>
                  )}
                </p>
              </div>
              <div className="space-y-2">
                {group.items.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    customerName={customerNameFor(transaction, customers)}
                    showActions
                    onEdit={() => setEditing(transaction)}
                    onDelete={() => setDeleting(transaction)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add transaction"
        description="Type the details yourself — the same checks apply as voice entry."
      >
        <TransactionForm
          onSaved={(transaction) => {
            setAddOpen(false)
            setToast(`Saved ${TYPE_META[transaction.type].label.toLowerCase()} of ${formatINR(transaction.amount)}`)
          }}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit transaction"
        description="Changes recalculate today’s totals and the customer’s khata immediately."
      >
        {editing && (
          <TransactionForm
            key={editing.id}
            mode="edit"
            editingId={editing.id}
            initial={draftFromTransaction(editing, customers)}
            source={editing.source}
            rawText={editing.rawText}
            submitLabel="Save changes"
            onSaved={() => {
              setEditing(null)
              setToast('Transaction updated')
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this transaction?"
        description={
          deleting
            ? `This removes the ${TYPE_META[deleting.type].label.toLowerCase()} of ${formatINR(
                deleting.amount,
              )}${deleting.description ? ` (${deleting.description})` : ''}. Dashboard totals and khata balances will be recalculated.`
            : ''
        }
        confirmLabel="Delete entry"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          deleteTransaction(deleting.id)
          setDeleting(null)
          setToast('Transaction deleted')
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lift lg:bottom-8"
        >
          <Check className="h-4 w-4 text-accent" aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  )
}
