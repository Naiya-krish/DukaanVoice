import { useId, useState, type FormEvent } from 'react'
import { AlertTriangle, Check, UserPlus } from 'lucide-react'
import type { Transaction, TransactionSource } from '../types'
import { TRANSACTION_TYPES, TYPE_META } from '../lib/constants'
import { cn } from '../lib/cn'
import { formatINR, todayKey } from '../lib/format'
import {
  draftToInput,
  emptyDraft,
  isLedgerType,
  validateDraft,
  type Draft,
  type DraftErrors,
} from '../lib/transactions'
import { useStore } from '../state/store'

export default function TransactionForm({
  initial,
  mode = 'create',
  editingId,
  submitLabel,
  source = 'manual',
  rawText,
  onSaved,
  onCancel,
}: {
  initial?: Partial<Draft>
  mode?: 'create' | 'edit'
  editingId?: string
  submitLabel?: string
  source?: TransactionSource
  rawText?: string
  onSaved: (transaction: Transaction) => void
  onCancel?: () => void
}) {
  const { data, addTransaction, updateTransaction } = useStore()
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(initial))
  const [errors, setErrors] = useState<DraftErrors>({})
  const [allowOverpay, setAllowOverpay] = useState(false)
  const fieldId = useId()

  const validation = validateDraft(draft, {
    customers: data.customers,
    transactions: data.transactions,
    excludeTransactionId: mode === 'edit' ? editingId : undefined,
  })

  const isNewCustomer =
    isLedgerType(draft.type) &&
    draft.customerName.trim().length >= 2 &&
    !validation.customer

  const update = (patch: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...patch }))
    setErrors({})
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const result = validateDraft(draft, {
      customers: data.customers,
      transactions: data.transactions,
      excludeTransactionId: mode === 'edit' ? editingId : undefined,
    })

    if (Object.keys(result.errors).length > 0) {
      setErrors(result.errors)
      return
    }

    if (result.overpay && !allowOverpay) {
      setErrors({
        amount: 'This repayment is larger than the pending udhaar. Tick the box below to record it anyway.',
      })
      return
    }

    try {
      const input = draftToInput(draft, {
        customers: data.customers,
        source,
        rawText,
        allowNegativeBalance: allowOverpay,
      })
      const transaction =
        mode === 'edit' && editingId ? updateTransaction(editingId, input) : addTransaction(input)
      setErrors({})
      onSaved(transaction)
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Could not save this transaction.' })
    }
  }

  const amountError = errors.amount

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <span className="label">Transaction type</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TRANSACTION_TYPES.map((type) => {
            const meta = TYPE_META[type]
            const Icon = meta.icon
            const active = draft.type === type
            return (
              <button
                key={type}
                type="button"
                onClick={() =>
                  update({
                    type,
                    customerName: isLedgerType(type) ? draft.customerName : '',
                  })
                }
                aria-pressed={active}
                className={cn(
                  'flex min-h-[64px] flex-col items-start gap-1.5 rounded-2xl border p-2.5 text-left transition',
                  active
                    ? 'border-brand-700 bg-brand-50 shadow-sm ring-1 ring-brand-700/20'
                    : 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/50',
                )}
              >
                <span className={cn('grid h-7 w-7 place-items-center rounded-lg', meta.iconWrap)}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold leading-tight text-ink">{meta.shortLabel}</span>
              </button>
            )
          })}
        </div>
        {errors.type && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
            {errors.type}
          </p>
        )}
      </div>

      <div>
        <label className="label" htmlFor={`${fieldId}-amount`}>
          Amount
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-muted"
          >
            ₹
          </span>
          <input
            id={`${fieldId}-amount`}
            inputMode="decimal"
            autoComplete="off"
            value={draft.amount}
            onChange={(event) => update({ amount: event.target.value })}
            placeholder="0"
            className={cn('field pl-10 text-2xl font-extrabold tabular-nums', amountError && 'border-rose-300 ring-4 ring-rose-50')}
            aria-invalid={Boolean(amountError)}
          />
        </div>
        {amountError && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
            {amountError}
          </p>
        )}
      </div>

      {isLedgerType(draft.type) && (
        <div>
          <label className="label" htmlFor={`${fieldId}-customer`}>
            Customer name
          </label>
          <input
            id={`${fieldId}-customer`}
            list={`${fieldId}-customers`}
            autoComplete="off"
            value={draft.customerName}
            onChange={(event) => update({ customerName: event.target.value })}
            placeholder="e.g. Rahul"
            className={cn('field', errors.customer && 'border-rose-300 ring-4 ring-rose-50')}
            aria-invalid={Boolean(errors.customer)}
          />
          <datalist id={`${fieldId}-customers`}>
            {data.customers.map((customer) => (
              <option key={customer.id} value={customer.name} />
            ))}
          </datalist>
          {isNewCustomer && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-700">
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              New customer “{draft.customerName.trim()}” will be added to your khata.
            </p>
          )}
          {validation.customer && (
            <p className="mt-1.5 text-xs text-muted">
              Pending udhaar: <span className="font-bold text-ink">{formatINR(validation.balance)}</span>
            </p>
          )}
          {errors.customer && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.customer}
            </p>
          )}
        </div>
      )}

      <div>
        <label className="label" htmlFor={`${fieldId}-description`}>
          Note <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id={`${fieldId}-description`}
          value={draft.description}
          onChange={(event) => update({ description: event.target.value })}
          maxLength={80}
          placeholder={
            draft.type === 'sale'
              ? 'e.g. Rice 10kg'
              : draft.type === 'expense'
                ? 'e.g. Milk bill'
                : draft.type === 'credit'
                  ? 'e.g. Monthly grocery'
                  : 'e.g. Part payment'
          }
          className={cn('field', errors.description && 'border-rose-300')}
        />
        {errors.description && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
            {errors.description}
          </p>
        )}
      </div>

      <div>
        <label className="label" htmlFor={`${fieldId}-date`}>
          Date
        </label>
        <input
          id={`${fieldId}-date`}
          type="date"
          value={draft.date}
          max={todayKey()}
          onChange={(event) => update({ date: event.target.value || todayKey() })}
          className="field"
        />
      </div>

      {validation.overpay && (
        <div className="rounded-2xl border border-accent/40 bg-accent-light/60 p-3.5">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent-dark" aria-hidden="true" />
            <div className="text-sm text-amber-900">
              <p className="font-bold">This repayment is more than the pending udhaar.</p>
              <p className="mt-0.5 text-[13px]">
                {validation.customer?.name} owes {formatINR(validation.balance)} right now. Recording{' '}
                {formatINR(validation.amount)} will make the balance negative.
              </p>
            </div>
          </div>
          <label className="mt-2.5 flex items-start gap-2 text-[13px] font-semibold text-amber-900">
            <input
              type="checkbox"
              checked={allowOverpay}
              onChange={(event) => {
                setAllowOverpay(event.target.checked)
                setErrors({})
              }}
              className="mt-0.5 h-4 w-4 rounded border-amber-400 text-brand-700 focus:ring-brand-200"
            />
            Record it anyway (for example, an advance payment)
          </label>
        </div>
      )}

      {errors.form && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
          {errors.form}
        </p>
      )}

      <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary order-2 sm:order-1">
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={validation.overpay && !allowOverpay}
          className="btn-primary order-1 sm:order-2"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {submitLabel ?? (mode === 'edit' ? 'Save changes' : 'Save transaction')}
        </button>
      </div>
    </form>
  )
}
