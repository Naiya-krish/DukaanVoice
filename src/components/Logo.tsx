import { Mic, Sparkles } from 'lucide-react'
import { cn } from '../lib/cn'

export default function Logo({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 shadow-lg shadow-emerald-950/25">
        <Mic className="h-5 w-5 text-white" aria-hidden="true" />
        <Sparkles
          className="absolute -right-1.5 -top-1.5 h-4 w-4 text-accent drop-shadow"
          aria-hidden="true"
        />
      </div>
      <div className="leading-tight">
        <p className="text-[17px] font-extrabold tracking-tight text-brand-900">
          Dukaan<span className="text-accent">Voice</span>
        </p>
        {!compact && (
          <p className="text-[10.5px] font-medium text-muted">Your Smart Voice-First Shop Assistant</p>
        )}
      </div>
    </div>
  )
}
