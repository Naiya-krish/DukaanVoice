import { cn } from '../lib/cn'

const BARS = [0.35, 0.6, 0.85, 0.5, 0.75, 1, 0.55, 0.7, 0.4, 0.65, 0.45]

export default function Waveform({ active }: { active: boolean }) {
  return (
    <div aria-hidden="true" className="flex h-10 items-end gap-1.5">
      {BARS.map((height, index) => (
        <span
          key={index}
          className={cn(
            'w-1.5 rounded-full bg-gradient-to-t from-brand-800 to-emerald-400',
            active ? 'animate-wave' : 'opacity-30',
          )}
          style={{
            height: active ? `${height * 100}%` : `${Math.max(height * 35, 12)}%`,
            animationDelay: `${index * 90}ms`,
            animationDuration: `${900 + (index % 4) * 180}ms`,
          }}
        />
      ))}
    </div>
  )
}
