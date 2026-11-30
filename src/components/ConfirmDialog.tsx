import { AlertTriangle } from 'lucide-react'
import Modal from './Modal'
import { cn } from '../lib/cn'

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
  danger = true,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  onConfirm: () => void
  onClose: () => void
  danger?: boolean
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="flex gap-3 rounded-2xl bg-brand-50/70 p-3.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-accent-dark">
          <AlertTriangle className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <p className="text-sm leading-relaxed text-ink/80">{description}</p>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="btn-secondary order-2 sm:order-1">
          Keep it
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={cn('order-1 sm:order-2', danger ? 'btn-danger' : 'btn-primary')}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
