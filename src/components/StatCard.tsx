import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../lib/cn'

const TONES = {
  emerald: { wrap: 'bg-emerald-50 text-emerald-700', value: 'text-ink' },
  amber: { wrap: 'bg-amber-50 text-amber-700', value: 'text-ink' },
  orange: { wrap: 'bg-orange-50 text-orange-700', value: 'text-accent-dark' },
  teal: { wrap: 'bg-teal-50 text-teal-700', value: 'text-ink' },
} as const

export default function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  tone = 'emerald',
  to,
}: {
  label: string
  value: string
  caption?: string
  icon: LucideIcon
  tone?: keyof typeof TONES
  to?: string
}) {
  const palette = TONES[tone]
  return (
    <div className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className={cn('grid h-9 w-9 place-items-center rounded-xl', palette.wrap)}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        {to && (
          <Link
            to={to}
            aria-label={`Open ${label}`}
            className="grid h-8 w-8 place-items-center rounded-full text-muted transition hover:bg-brand-50 hover:text-brand-900"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div>
        <p className="text-[12.5px] font-semibold text-muted">{label}</p>
        <p className={cn('stat-value mt-1 text-2xl sm:text-[26px]', palette.value)}>{value}</p>
        {caption && <p className="mt-1 text-[11.5px] leading-snug text-muted">{caption}</p>}
      </div>
    </div>
  )
}
