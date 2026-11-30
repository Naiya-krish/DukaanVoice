import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'
import TransactionRow from '../components/TransactionRow'
import TransactionForm from '../components/TransactionForm'
import { cn } from '../lib/cn'
import { customerLedger } from '../lib/analytics'
import { formatDateLong, formatINR, initials } from '../lib/format'
import { useStore } from '../state/store'
import type { Customer } from '../types'

export default function Khata() {
  const { data, addCustomer, renameCustomer, deleteCustomer } = useStore()
  const { customers, transactions } = data

  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newError, setNewError] = useState<string | null>(null)
  const [renameTarget, setRenameTarget] = useState<Customer | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [renameError, setRenameError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  const [entryTarget, setEntryTarget] = useState<{ type: 'credit' | 'repayment'; customer: Customer } | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const ledgers = useMemo(() => customerLedger(customers, transactions), [customers, transactions])
  const totalPending = ledgers.reduce((sum, ledger) => sum + Math.max(ledger.balance, 0), 0)
  const totalGiven = ledgers.reduce((sum, ledger) => sum + ledger.given, 0)
  const totalRecovered = ledgers.reduce((sum, ledger) => sum + ledger.repaid, 0)
  const dueCustomers = ledgers.filter((ledger) => ledger.balance > 0).length

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return [...ledgers]
      .sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name))
      .filter((ledger) => {
        if (!query) return true
        return (
          ledger.customer.name.toLowerCase().includes(query) ||
          (ledger.customer.phone ?? '').includes(query)
        )
      })
  }, [ledgers, search])

  const handleAddCustomer = (event: FormEvent) => {
    event.preventDefault()
    setNewError(null)
    const phone = newPhone.trim()
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      setNewError('Enter a 10-digit Indian mobile number, or leave the phone blank.')
      return
    }
    try {
      const customer = addCustomer(newName, phone)
      setAddOpen(false)
      setNewName('')
      setNewPhone('')
      setToast(`${customer.name} added to your khata`)
    } catch (error) {
      setNewError(error instanceof Error ? error.message : 'Could not add this customer.')
    }
  }

  const handleRename = (event: FormEvent) => {
    event.preventDefault()
    if (!renameTarget) return
    setRenameError(null)
    try {
      renameCustomer(renameTarget.id, renameValue)
      setRenameTarget(null)
      setToast('Customer name updated')
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : 'Could not rename this customer.')
    }
  }

  const confirmDeleteCustomer = () => {
    if (!deleteTarget) return
    const result = deleteCustomer(deleteTarget.id)
    if (!result.ok) {
      setToast(result.reason ?? 'Could not delete this customer.')
    } else {
      setToast(`${deleteTarget.name} removed`)
    }
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Udhaar Manager"
        subtitle="Give credit, record repayments, and always know who owes what."
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Add customer
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-[11.5px] font-semibold text-muted">Total pending udhaar</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-accent-dark">
            {formatINR(totalPending)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            {dueCustomers} {dueCustomers === 1 ? 'customer' : 'customers'} with a balance
          </p>
        </div>
        <div className="card p-4">
          <p className="text-[11.5px] font-semibold text-muted">Customers</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{customers.length}</p>
          <p className="mt-0.5 text-[11px] text-muted">In your khata book</p>
        </div>
        <div className="card p-4">
          <p className="text-[11.5px] font-semibold text-muted">Credit given</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{formatINR(totalGiven)}</p>
          <p className="mt-0.5 text-[11px] text-muted">All recorded udhaar</p>
        </div>
        <div className="card p-4">
          <p className="text-[11.5px] font-semibold text-muted">Repayments received</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-brand-700">
            {formatINR(totalRecovered)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">Money recovered so far</p>
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search customer by name or phone"
          aria-label="Search customers"
          className="field pl-10"
        />
      </div>

      {customers.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
          title="Your khata is empty"
          description="Add a customer to start tracking udhaar and repayments. You can also create one just by saying a name."
          action={
            <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Add your first customer
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No customer matches that search"
          description="Try another name, or clear the search to see every khata."
          action={
            <button type="button" onClick={() => setSearch('')} className="btn-secondary">
              Clear search
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((ledger) => {
            const isOpen = expanded === ledger.customer.id
            return (
              <section key={ledger.customer.id} className="card p-4" aria-label={`Khata for ${ledger.customer.name}`}>
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-sm font-extrabold text-brand-900">
                    {initials(ledger.customer.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-extrabold text-ink">{ledger.customer.name}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      {ledger.customer.phone ? ledger.customer.phone : 'No phone saved'} ·{' '}
                      {ledger.entryCount} {ledger.entryCount === 1 ? 'entry' : 'entries'}
                    </p>
                    {ledger.lastActivity && (
                      <p className="mt-0.5 text-[11px] text-muted">
                        Last activity {formatDateLong(ledger.lastActivity)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    <div className="text-right">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                        Outstanding
                      </p>
                      <p
                        className={cn(
                          'text-xl font-extrabold tabular-nums',
                          ledger.balance > 0
                            ? 'text-accent-dark'
                            : ledger.balance < 0
                              ? 'text-teal-700'
                              : 'text-brand-700',
                        )}
                      >
                        {formatINR(Math.abs(ledger.balance))}
                      </p>
                      {ledger.balance < 0 && (
                        <p className="text-[10px] font-semibold text-teal-700">advance with you</p>
                      )}
                      {ledger.balance === 0 && (
                        <p className="text-[10px] font-semibold text-brand-700">settled</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setEntryTarget({ type: 'credit', customer: ledger.customer })}
                    className="btn-secondary min-h-[40px] px-2 text-xs"
                  >
                    <ArrowUpRight className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    Give udhaar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryTarget({ type: 'repayment', customer: ledger.customer })}
                    className="btn-secondary min-h-[40px] px-2 text-xs"
                  >
                    <ArrowDownLeft className="h-4 w-4 text-teal-600" aria-hidden="true" />
                    Received payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : ledger.customer.id)}
                    aria-expanded={isOpen}
                    className="btn-secondary min-h-[40px] px-2 text-xs"
                  >
                    <ChevronDown
                      className={cn('h-4 w-4 transition', isOpen && 'rotate-180')}
                      aria-hidden="true"
                    />
                    History
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRenameTarget(ledger.customer)
                        setRenameValue(ledger.customer.name)
                        setRenameError(null)
                      }}
                      aria-label={`Rename ${ledger.customer.name}`}
                      className="btn-secondary min-h-[40px] flex-1 px-2"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ledger.customer)}
                      aria-label={`Delete ${ledger.customer.name}`}
                      className="btn-secondary min-h-[40px] flex-1 px-2 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-3 animate-fade-up space-y-2 border-t border-line pt-3">
                    {ledger.transactions.length === 0 ? (
                      <p className="rounded-2xl bg-page px-3.5 py-3 text-sm text-muted">
                        No udhaar or repayment entries for {ledger.customer.name} yet.
                      </p>
                    ) : (
                      ledger.transactions.map((transaction) => (
                        <TransactionRow
                          key={transaction.id}
                          transaction={transaction}
                          customerName={ledger.customer.name}
                        />
                      ))
                    )}
                    <div className="flex items-center justify-between rounded-2xl bg-page px-3.5 py-2.5 text-xs font-semibold text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                        Given {formatINR(ledger.given)} · Repaid {formatINR(ledger.repaid)}
                      </span>
                      <span className="text-ink">Balance {formatINR(ledger.balance)}</span>
                    </div>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}

      <p className="flex items-start gap-1.5 px-1 text-[11px] leading-snug text-muted">
        <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
        A repayment cannot be larger than the pending udhaar unless you explicitly mark it as an
        advance. Deleting a customer is only possible after their entries are removed.
      </p>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add customer"
        description="Names are enough — phone numbers are optional."
      >
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div>
            <label className="label" htmlFor="customer-name">
              Customer name
            </label>
            <input
              id="customer-name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="e.g. Rahul Das"
              autoFocus
              className="field"
            />
          </div>
          <div>
            <label className="label" htmlFor="customer-phone">
              Phone <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="customer-phone"
              inputMode="numeric"
              value={newPhone}
              onChange={(event) => setNewPhone(event.target.value)}
              placeholder="10-digit mobile number"
              className="field"
            />
          </div>
          {newError && (
            <p role="alert" className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {newError}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary order-2 sm:order-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary order-1 sm:order-2">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Add customer
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(entryTarget)}
        onClose={() => setEntryTarget(null)}
        title={entryTarget?.type === 'repayment' ? 'Record repayment' : 'Give udhaar'}
        description={
          entryTarget
            ? `For ${entryTarget.customer.name} · pending balance ${formatINR(
                ledgers.find((ledger) => ledger.customer.id === entryTarget.customer.id)?.balance ?? 0,
              )}`
            : undefined
        }
      >
        {entryTarget && (
          <TransactionForm
            key={`${entryTarget.type}-${entryTarget.customer.id}`}
            initial={{ type: entryTarget.type, customerName: entryTarget.customer.name }}
            submitLabel={entryTarget.type === 'repayment' ? 'Save repayment' : 'Save udhaar'}
            onSaved={(transaction) => {
              setEntryTarget(null)
              setToast(
                entryTarget.type === 'repayment'
                  ? `Repayment of ${formatINR(transaction.amount)} recorded`
                  : `Udhaar of ${formatINR(transaction.amount)} recorded`,
              )
            }}
            onCancel={() => setEntryTarget(null)}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename customer"
        description="The new name appears on every past entry."
      >
        <form onSubmit={handleRename} className="space-y-4">
          <div>
            <label className="label" htmlFor="rename-customer">
              Customer name
            </label>
            <input
              id="rename-customer"
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              autoFocus
              className="field"
            />
          </div>
          {renameError && (
            <p role="alert" className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {renameError}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setRenameTarget(null)} className="btn-secondary order-2 sm:order-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary order-1 sm:order-2">
              Save name
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this customer?"
        description={
          deleteTarget
            ? `${deleteTarget.name} will be removed from your khata. Customers with udhaar entries cannot be deleted until those entries are removed.`
            : ''
        }
        confirmLabel="Delete customer"
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteCustomer}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-brand-900 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lift lg:bottom-8"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
