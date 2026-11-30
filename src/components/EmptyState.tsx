import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'

export default function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-brand-100 bg-brand-50/40 px-6 py-10 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand-700 shadow-soft">
        {icon ?? <Sparkles className="h-5 w-5" aria-hidden="true" />}
      </div>
      <p className="mt-3 text-base font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
