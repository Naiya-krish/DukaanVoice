import { Pencil, Trash2 } from 'lucide-react'
import type { Transaction } from '../types'
import { TYPE_META } from '../lib/constants'
import { cn } from '../lib/cn'
import { formatINR, formatTime } from '../lib/format'

export default function TransactionRow({
  transaction,
  customerName,
  onEdit,
  onDelete,
  showActions = false,
}: {
  transaction: Transaction
  customerName?: string
  onEdit?: () => void
  onDelete?: () => void
  showActions?: boolean
}) {
  const meta = TYPE_META[transaction.type]
  const Icon = meta.icon
  const positive = meta.sign > 0

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line/80 bg-white p-3 transition hover:border-brand-100 hover:bg-brand-50/20">
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', meta.iconWrap)}>
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">
          {transaction.description || meta.label}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] text-muted">
          {meta.shortLabel}
          {customerName ? ` · ${customerName}` : ''} · {formatTime(transaction.date)}
          {transaction.source === 'voice' ? ' · voice' : ''}
        </p>
      </div>
      <p
        className={cn(
          'shrink-0 text-sm font-extrabold tabular-nums',
          positive ? 'text-brand-700' : 'text-ink',
        )}
      >
        <span className="sr-only">{positive ? 'Received' : 'Spent'} </span>
        {positive ? '+' : '−'}
        {formatINR(transaction.amount)}
      </p>
      {showActions && (
        <div className="flex shrink-0 items-center gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${transaction.description || meta.label} of ${formatINR(transaction.amount)}`}
              className="grid h-9 w-9 place-items-center rounded-xl text-muted transition hover:bg-brand-50 hover:text-brand-900"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${transaction.description || meta.label} of ${formatINR(transaction.amount)}`}
              className="grid h-9 w-9 place-items-center rounded-xl text-muted transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
