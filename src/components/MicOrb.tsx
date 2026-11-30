import { Loader2, Mic, Square } from 'lucide-react'
import { cn } from '../lib/cn'

export type MicState = 'idle' | 'listening' | 'processing'

export default function MicOrb({
  state,
  onPress,
  disabled = false,
}: {
  state: MicState
  onPress: () => void
  disabled?: boolean
}) {
  const listening = state === 'listening'
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      aria-label={listening ? 'Stop listening' : 'Start voice input'}
      aria-pressed={listening}
      className="group relative grid h-32 w-32 shrink-0 place-items-center rounded-full focus-visible:ring-offset-4 disabled:opacity-70 sm:h-36 sm:w-36"
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 rounded-full border border-brand-200/70 bg-brand-100/50',
          listening && 'animate-pulse-ring',
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-4 rounded-full border border-brand-200/70 bg-brand-100/60',
          listening && 'animate-pulse-ring',
        )}
        style={{ animationDelay: '600ms' }}
      />
      <span
        className={cn(
          'relative grid h-24 w-24 place-items-center rounded-full text-white shadow-[0_18px_40px_-12px_rgba(6,78,59,0.65)] transition-transform duration-300 active:scale-95 sm:h-28 sm:w-28',
          listening
            ? 'bg-gradient-to-br from-emerald-500 via-brand-700 to-brand-900'
            : 'bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 group-hover:scale-[1.03]',
        )}
      >
        {state === 'processing' ? (
          <Loader2 className="h-9 w-9 animate-spin" aria-hidden="true" />
        ) : listening ? (
          <Square className="h-8 w-8" fill="currentColor" aria-hidden="true" />
        ) : (
          <Mic className="h-10 w-10" aria-hidden="true" />
        )}
        <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20" />
      </span>
      <span className="absolute -bottom-1 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-950 shadow">
        {listening ? 'Tap to stop' : 'Tap to speak'}
      </span>
    </button>
  )
}
