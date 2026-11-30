import { useEffect, useState, type FormEvent } from 'react'
import {
  Check,
  Database,
  Globe,
  MicOff,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Volume2,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import ConfirmDialog from '../components/ConfirmDialog'
import { LANGUAGES } from '../lib/constants'
import { cn } from '../lib/cn'
import { isSpeechRecognitionSupported } from '../lib/speech'
import { useStore } from '../state/store'
import type { LanguageCode } from '../types'

export default function Settings() {
  const { data, updateSettings, resetDemoData, clearAllData } = useStore()
  const { settings, transactions, customers } = data
  const [shopName, setShopName] = useState(settings.shopName)
  const [ownerName, setOwnerName] = useState(settings.ownerName)
  const [toast, setToast] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const speechSupported = isSpeechRecognitionSupported()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const handleProfileSave = (event: FormEvent) => {
    event.preventDefault()
    updateSettings({
      shopName: shopName.trim() || 'My Dukaan',
      ownerName: ownerName.trim() || 'Shopkeeper',
    })
    setToast('Shop details saved')
  }

  const chooseLanguage = (code: LanguageCode) => {
    updateSettings({ language: code })
    setToast(`Voice language set to ${LANGUAGES.find((language) => language.code === code)?.english}`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Make DukaanVoice fit your shop. Everything here is stored only in this browser."
      />

      <section className="card p-4 sm:p-5" aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="section-title">
          Shop details
        </h2>
        <p className="subtle">Used in the dashboard greeting and spoken confirmations.</p>
        <form onSubmit={handleProfileSave} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="shop-name">
              Shop name
            </label>
            <input
              id="shop-name"
              value={shopName}
              onChange={(event) => setShopName(event.target.value)}
              maxLength={60}
              className="field"
            />
          </div>
          <div>
            <label className="label" htmlFor="owner-name">
              Shopkeeper name
            </label>
            <input
              id="owner-name"
              value={ownerName}
              onChange={(event) => setOwnerName(event.target.value)}
              maxLength={40}
              className="field"
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary w-full sm:w-auto">
              <Save className="h-4 w-4" aria-hidden="true" />
              Save details
            </button>
          </div>
        </form>
      </section>

      <section className="card p-4 sm:p-5" aria-labelledby="language-heading">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-100 text-brand-800">
            <Globe className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="language-heading" className="section-title">
              Voice language
            </h2>
            <p className="subtle">Speech recognition and spoken replies use this language.</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {LANGUAGES.map((language) => {
            const active = settings.language === language.code
            return (
              <button
                key={language.code}
                type="button"
                onClick={() => chooseLanguage(language.code)}
                aria-pressed={active}
                className={cn(
                  'rounded-2xl border p-3.5 text-left transition',
                  active
                    ? 'border-brand-700 bg-brand-50 ring-1 ring-brand-700/20'
                    : 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/50',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-ink">{language.label}</span>
                  {active && (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-700 text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <span className="mt-0.5 block text-[11px] font-semibold text-muted">
                  {language.english}
                </span>
                <span className="mt-1.5 block text-[11.5px] leading-snug text-muted">
                  “{language.example}”
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-3 rounded-2xl bg-page px-3.5 py-2.5 text-[11.5px] leading-snug text-muted">
          The screen labels stay in English for clarity, while voice understanding and assistant
          replies use your chosen language.
        </p>
      </section>

      <section className="card p-4 sm:p-5" aria-labelledby="voice-heading">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-100 text-brand-800">
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="voice-heading" className="section-title">
              Voice assistant
            </h2>
            <p className="subtle">Speak confirmations and browser support</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line px-3.5 py-3">
            <div>
              <p className="text-sm font-bold text-ink">Speak confirmations aloud</p>
              <p className="text-[11.5px] text-muted">
                Reads the assistant reply in your chosen language.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.speakReplies}
              aria-label="Speak confirmations aloud"
              onClick={() => updateSettings({ speakReplies: !settings.speakReplies })}
              className={cn(
                'relative h-7 w-12 shrink-0 rounded-full transition',
                settings.speakReplies ? 'bg-brand-700' : 'bg-line',
              )}
            >
              <span
                className={cn(
                  'absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all',
                  settings.speakReplies ? 'left-6' : 'left-1',
                )}
              />
            </button>
          </div>

          <div
            className={cn(
              'flex items-start gap-2 rounded-2xl px-3.5 py-3 text-[12.5px] leading-snug',
              speechSupported
                ? 'bg-brand-50 text-brand-900'
                : 'bg-amber-50 text-amber-900',
            )}
          >
            {speechSupported ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <MicOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <p>
              {speechSupported
                ? 'Live speech recognition is available in this browser. Chrome and Edge give the most reliable Bengali, Hindi and English results.'
                : 'This browser does not expose the Web Speech API. The Voice page still works with the typed-entry fallback, and all transactions can be recorded normally.'}
            </p>
          </div>
        </div>
      </section>

      <section className="card p-4 sm:p-5" aria-labelledby="data-heading">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-100 text-brand-800">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="data-heading" className="section-title">
              Data and privacy
            </h2>
            <p className="subtle">Stored locally in this browser — no account, no server.</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-page px-3.5 py-3">
            <p className="text-[11px] font-semibold text-muted">Transactions saved</p>
            <p className="text-xl font-extrabold tabular-nums text-ink">{transactions.length}</p>
          </div>
          <div className="rounded-2xl bg-page px-3.5 py-3">
            <p className="text-[11px] font-semibold text-muted">Customers in khata</p>
            <p className="text-xl font-extrabold tabular-nums text-ink">{customers.length}</p>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="btn-secondary flex-1"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Restore demo data
          </button>
          <button type="button" onClick={() => setClearOpen(true)} className="btn-danger flex-1">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear all data
          </button>
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
          <p className="text-[11.5px] leading-relaxed text-muted">
            DukaanVoice is a voice-first shop assistant for the Scaler × Wispr India challenge. All
            transactions, customer khatas and settings live in this browser&apos;s local storage. No
            paid AI service or API key is required — intent parsing runs locally.
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={resetOpen}
        title="Restore demo data?"
        description="This replaces all current transactions and customers with the six-day sample shop history used for demonstrations."
        confirmLabel="Restore demo data"
        danger={false}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData()
          setResetOpen(false)
          setToast('Demo data restored')
        }}
      />

      <ConfirmDialog
        open={clearOpen}
        title="Clear all data?"
        description="Every transaction and customer will be deleted from this browser. This cannot be undone."
        confirmLabel="Clear everything"
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          clearAllData()
          setClearOpen(false)
          setToast('All shop data cleared')
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lift lg:bottom-8"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
