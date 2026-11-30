import { LANGUAGES } from '../lib/constants'
import { cn } from '../lib/cn'
import type { LanguageCode } from '../types'

export default function LanguagePills({
  value,
  onChange,
  size = 'md',
}: {
  value: LanguageCode
  onChange: (code: LanguageCode) => void
  size?: 'sm' | 'md'
}) {
  return (
    <div
      role="group"
      aria-label="Voice language"
      className="inline-flex rounded-2xl border border-line bg-white p-1 shadow-sm"
    >
      {LANGUAGES.map((language) => {
        const active = language.code === value
        return (
          <button
            key={language.code}
            type="button"
            onClick={() => onChange(language.code)}
            aria-pressed={active}
            className={cn(
              'rounded-xl font-semibold transition',
              size === 'sm' ? 'min-h-[36px] px-2.5 text-xs' : 'min-h-[40px] px-3 text-sm',
              active ? 'bg-brand-900 text-white shadow-sm' : 'text-muted hover:bg-brand-50 hover:text-brand-900',
            )}
          >
            {language.label}
          </button>
        )
      })}
    </div>
  )
}
