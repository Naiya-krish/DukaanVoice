import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Keyboard,
  Lightbulb,
  Pencil,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import LanguagePills from '../components/LanguagePills'
import PageHeader from '../components/PageHeader'
import MicOrb from '../components/MicOrb'
import Waveform from '../components/Waveform'
import TransactionForm from '../components/TransactionForm'
import { useSpeechRecognition, speakText } from '../lib/speech'
import { parseUtterance, extractQueryCustomer, type QueryIntent, type TransactionIntent } from '../lib/parser'
import {
  EXAMPLE_COMMANDS,
  answerQuery,
  clarifyMessage,
  greetingMessage,
  intentMessage,
  savedMessage,
  typeLabelFor,
  unknownMessage,
  type ClarifyField,
} from '../lib/assistant'
import { languageOption } from '../lib/constants'
import { customerLedger, summarize } from '../lib/analytics'
import { formatINR, todayKey, uid } from '../lib/format'
import { draftToInput, validateDraft, type Draft } from '../lib/transactions'
import { useStore } from '../state/store'
import type { LanguageCode, Transaction } from '../types'
import { cn } from '../lib/cn'

type Phase = 'idle' | 'listening' | 'review' | 'saved'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  tone?: 'normal' | 'success' | 'question' | 'error'
}

export default function Voice() {
  const { data, addTransaction, updateSettings } = useStore()
  const { settings, customers, transactions } = data
  const lang = settings.language

  const [phase, setPhase] = useState<Phase>('idle')
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: uid('msg'), role: 'assistant', text: greetingMessage(settings.language) },
  ])
  const [review, setReview] = useState<{ draft: Draft; intent: TransactionIntent } | null>(null)
  const [previewMode, setPreviewMode] = useState<'preview' | 'edit'>('preview')
  const [savedTransaction, setSavedTransaction] = useState<Transaction | null>(null)
  const [manualText, setManualText] = useState('')
  const [manualOpen, setManualOpen] = useState(false)
  const [allowOverpay, setAllowOverpay] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const manualInputRef = useRef<HTMLInputElement | null>(null)
  const feedRef = useRef<HTMLDivElement | null>(null)

  const summary = useMemo(() => summarize(customers, transactions), [customers, transactions])
  const ledgers = useMemo(() => customerLedger(customers, transactions), [customers, transactions])

  const pushMessage = useCallback((message: Omit<ChatMessage, 'id'>) => {
    setMessages((current) => [...current, { ...message, id: uid('msg') }])
  }, [])

  const speak = useCallback(
    (text: string) => {
      if (settings.speakReplies) speakText(text, lang)
    },
    [settings.speakReplies, lang],
  )

  const answerFor = useCallback(
    (query: QueryIntent) => {
      const customerName = query.customerName ?? extractQueryCustomer(query.rawText)
      return answerQuery(query.query, { summary, ledgers }, lang, customerName)
    },
    [summary, ledgers, lang],
  )

  const completeSave = useCallback(
    (transaction: Transaction, customerLabel?: string | null) => {
      const name =
        customerLabel ??
        customers.find((customer) => customer.id === transaction.customerId)?.name ??
        null
      const message = savedMessage(transaction, name, lang)
      setSavedTransaction(transaction)
      setPhase('saved')
      setReview(null)
      setPreviewMode('preview')
      setAllowOverpay(false)
      pushMessage({ role: 'assistant', text: message, tone: 'success' })
      speak(message)
    },
    [customers, lang, pushMessage, speak],
  )

  const handleUtterance = useCallback(
    (text: string) => {
      const clean = text.trim()
      if (!clean) return
      setLocalError(null)
      pushMessage({ role: 'user', text: clean })
      setSavedTransaction(null)

      const parsed = parseUtterance(clean)

      if (parsed.kind === 'query') {
        const answer = answerFor(parsed)
        pushMessage({ role: 'assistant', text: answer })
        setReview(null)
        setPhase('idle')
        speak(answer)
        return
      }

      if (parsed.kind === 'unknown') {
        const message = unknownMessage(lang, parsed.amount)
        pushMessage({ role: 'assistant', text: message, tone: 'question' })
        setReview(null)
        setPhase('idle')
        speak(message)
        return
      }

      const draft: Draft = {
        type: parsed.type ?? '',
        amount: parsed.amount !== null ? String(parsed.amount) : '',
        customerName: parsed.customerName ?? '',
        description: parsed.description,
        date: todayKey(),
      }

      const missing: ClarifyField[] = []
      if (parsed.amount === null) missing.push('amount')
      if (!parsed.type) missing.push('type')
      if ((parsed.type === 'credit' || parsed.type === 'repayment') && !parsed.customerName) {
        missing.push('customer')
      }

      const message =
        missing.length === 0
          ? intentMessage(parsed, lang)
          : missing.map((field) => clarifyMessage(field, lang)).join(' ')

      pushMessage({ role: 'assistant', text: message, tone: missing.length ? 'question' : 'normal' })
      setReview({ draft, intent: parsed })
      setPreviewMode(missing.length === 0 ? 'preview' : 'edit')
      setAllowOverpay(false)
      setPhase('review')
      speak(message)
    },
    [answerFor, lang, pushMessage, speak],
  )

  const speech = useSpeechRecognition({ lang, onResult: handleUtterance })

  useEffect(() => {
    if (!speech.listening && phase === 'listening') {
      setPhase('idle')
    }
  }, [speech.listening, phase])

  useEffect(() => {
    const node = feedRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages.length])

  const handleMic = () => {
    if (speech.listening) {
      speech.stop()
      return
    }
    if (!speech.supported) {
      setManualOpen(true)
      setLocalError(
        'Live speech recognition is not available in this browser. Use the text box below — or open DukaanVoice in Chrome or Edge for voice input.',
      )
      return
    }
    setLocalError(null)
    setSavedTransaction(null)
    setReview(null)
    setPreviewMode('preview')
    setAllowOverpay(false)
    setPhase('listening')
    speech.start()
  }

  const handleManualSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const text = manualText.trim()
    if (!text) return
    handleUtterance(text)
    setManualText('')
  }

  const handleConfirm = () => {
    if (!review) return
    const validation = validateDraft(review.draft, { customers, transactions })
    if (Object.keys(validation.errors).length > 0) {
      setPreviewMode('edit')
      const message =
        validation.errors.amount ??
        validation.errors.customer ??
        validation.errors.type ??
        clarifyMessage('type', lang)
      pushMessage({ role: 'assistant', text: message, tone: 'question' })
      speak(message)
      return
    }
    if (validation.overpay && !allowOverpay) return

    try {
      const transaction = addTransaction(
        draftToInput(review.draft, {
          customers,
          source: 'voice',
          rawText: review.intent.rawText,
          allowNegativeBalance: allowOverpay,
        }),
      )
      completeSave(transaction, review.draft.customerName.trim() || null)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save this transaction.'
      pushMessage({ role: 'assistant', text: message, tone: 'error' })
      setLocalError(message)
    }
  }

  const startOver = () => {
    setPhase('idle')
    setSavedTransaction(null)
    setReview(null)
    setPreviewMode('preview')
    setAllowOverpay(false)
    setLocalError(null)
  }

  useEffect(() => {
    if (manualOpen) manualInputRef.current?.focus()
  }, [manualOpen])

  const previewValidation = review
    ? validateDraft(review.draft, { customers, transactions })
    : null
  const previewErrors = previewValidation
    ? (Object.values(previewValidation.errors).filter(Boolean) as string[])
    : []
  const previewComplete = previewErrors.length === 0
  const previewAmount =
    previewValidation && Number.isFinite(previewValidation.amount) ? previewValidation.amount : null

  const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user')
  const liveTranscript = speech.listening
    ? speech.interimText || speech.finalText
    : lastUserMessage?.text ?? ''
  const errorMessage = localError ?? speech.error
  const heroState: 'idle' | 'listening' = speech.listening ? 'listening' : 'idle'

  return (
    <div className="space-y-5">
      <PageHeader
        title="Voice Assistant"
        subtitle="Speak in Bengali, Hindi or English. DukaanVoice shows what it understood before saving anything."
        actions={<LanguagePills value={lang} onChange={(code: LanguageCode) => updateSettings({ language: code })} />}
      />

      <section
        aria-labelledby="voice-hero-heading"
        className="relative overflow-hidden rounded-[32px] border border-brand-100 bg-gradient-to-b from-white via-brand-50/70 to-brand-100/60 p-5 shadow-soft sm:p-8"
      >
        <div className="pointer-events-none absolute -left-16 top-0 h-52 w-52 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 bottom-0 h-52 w-52 rounded-full bg-accent/15 blur-3xl" />

        <div className="relative flex flex-col items-center text-center">
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide',
              speech.listening
                ? 'border-emerald-200 bg-white text-emerald-700'
                : 'border-line bg-white/80 text-muted',
            )}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                speech.listening ? 'animate-pulse bg-emerald-500' : phase === 'review' ? 'bg-accent' : 'bg-brand-700',
              )}
              aria-hidden="true"
            />
            {speech.listening
              ? 'Listening…'
              : phase === 'review'
                ? 'Review before saving'
                : phase === 'saved'
                  ? 'Saved to your khata'
                  : 'Ready when you are'}
          </span>

          <h2 id="voice-hero-heading" className="sr-only">
            Speak a transaction
          </h2>

          <div className="mt-5">
            <MicOrb state={heroState} onPress={handleMic} />
          </div>

          <div className="mt-4">
            <Waveform active={speech.listening} />
          </div>

          <div
            aria-live="polite"
            className="mt-3 w-full max-w-xl rounded-2xl border border-white bg-white/85 px-4 py-3 text-left shadow-sm"
          >
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted">
              {speech.listening ? 'Live transcription' : 'Last thing you said'}
            </p>
            <p
              className={cn(
                'mt-1 min-h-[28px] text-[17px] font-semibold leading-snug sm:text-lg',
                liveTranscript ? 'text-ink' : 'text-muted/70',
              )}
            >
              {liveTranscript ||
                `Tap the mic and say: “${EXAMPLE_COMMANDS[lang][0]}”`}
              {speech.listening && !speech.interimText && !speech.finalText && (
                <span className="ml-1 inline-block animate-pulse text-brand-700">…</span>
              )}
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-3 flex w-full max-w-xl items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-left text-[13px] text-amber-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="flex-1">{errorMessage}</p>
              <button
                type="button"
                onClick={() => {
                  speech.clearError()
                  setLocalError(null)
                }}
                aria-label="Dismiss message"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-amber-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="mt-4 w-full max-w-xl">
            <p className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-muted">
              <Lightbulb className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Try saying
            </p>
            <div className="flex snap-x gap-2 overflow-x-auto pb-1 no-scrollbar">
              {EXAMPLE_COMMANDS[lang].slice(0, 4).map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleUtterance(example)}
                  className="snap-start whitespace-nowrap rounded-full border border-brand-100 bg-white/90 px-3 py-2 text-xs font-semibold text-brand-900 shadow-sm transition hover:border-brand-200 hover:bg-white"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {phase === 'saved' && savedTransaction && (
        <section className="card relative overflow-hidden p-5 sm:p-6" aria-live="polite">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-100/70 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="grid h-14 w-14 shrink-0 animate-pop place-items-center rounded-full bg-brand-700 text-white shadow-lg shadow-emerald-900/25">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
                Saved successfully
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-ink">
                {formatINR(savedTransaction.amount)}{' '}
                {typeLabelFor(savedTransaction.type, lang)}
                {savedTransaction.description ? ` · ${savedTransaction.description}` : ''}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                Today&apos;s sales are now{' '}
                <span className="font-bold text-ink">{formatINR(summary.todaySales)}</span> and udhaar
                pending is{' '}
                <span className="font-bold text-ink">{formatINR(summary.totalOutstanding)}</span>.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:w-auto">
              <button type="button" onClick={startOver} className="btn-primary">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Record another
              </button>
              <Link to="/transactions" className="btn-secondary">
                View transactions
              </Link>
            </div>
          </div>
        </section>
      )}

      {review && (
        <section className="card p-4 sm:p-5" aria-labelledby="review-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-100 text-brand-800">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="review-heading" className="section-title">
                  Transaction preview
                </h2>
                <p className="subtle">Nothing is saved until you confirm</p>
              </div>
            </div>
            <span
              className={cn(
                'chip',
                previewComplete
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                  : 'bg-amber-50 text-amber-700 ring-amber-100',
              )}
            >
              {previewComplete ? 'Ready to save' : 'Needs details'}
            </span>
          </div>

          {previewMode === 'edit' ? (
            <div className="mt-4">
              <TransactionForm
                initial={review.draft}
                source="voice"
                rawText={review.intent.rawText}
                submitLabel="Confirm & save"
                onSaved={(transaction) =>
                  completeSave(transaction, review.draft.customerName.trim() || null)
                }
                onCancel={() => setPreviewMode('preview')}
              />
            </div>
          ) : (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-page p-3">
                  <dt className="text-[11px] font-semibold text-muted">Amount</dt>
                  <dd className="mt-0.5 text-xl font-extrabold tabular-nums text-ink">
                    {previewAmount !== null ? formatINR(previewAmount) : 'Not heard'}
                  </dd>
                </div>
                <div className="rounded-2xl bg-page p-3">
                  <dt className="text-[11px] font-semibold text-muted">Type</dt>
                  <dd className="mt-0.5 text-[15px] font-bold text-ink">
                    {review.draft.type ? typeLabelFor(review.draft.type, lang) : 'Not chosen'}
                  </dd>
                </div>
                {(review.draft.type === 'credit' || review.draft.type === 'repayment') && (
                  <div className="rounded-2xl bg-page p-3">
                    <dt className="text-[11px] font-semibold text-muted">Customer</dt>
                    <dd className="mt-0.5 truncate text-[15px] font-bold text-ink">
                      {review.draft.customerName.trim() || 'Not heard'}
                    </dd>
                  </div>
                )}
                <div className="rounded-2xl bg-page p-3">
                  <dt className="text-[11px] font-semibold text-muted">Note</dt>
                  <dd className="mt-0.5 truncate text-[15px] font-bold text-ink">
                    {review.draft.description.trim() || '—'}
                  </dd>
                </div>
                <div className="rounded-2xl bg-page p-3">
                  <dt className="text-[11px] font-semibold text-muted">Date</dt>
                  <dd className="mt-0.5 text-[15px] font-bold text-ink">Today</dd>
                </div>
                <div className="col-span-2 rounded-2xl border border-line/80 bg-white px-3 py-2.5 text-[11.5px] text-muted">
                  Heard: <span className="font-semibold text-ink/80">“{review.intent.rawText}”</span>
                </div>
              </dl>

              {!previewComplete && (
                <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
                  <p className="font-bold">I need a little more detail</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[13px]">
                    {previewErrors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}

              {previewValidation && previewValidation.overpay && (
                <div className="mt-3 rounded-2xl border border-accent/40 bg-accent-light/60 p-3.5 text-sm text-amber-900">
                  <p className="flex items-start gap-2 font-bold">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    Repayment is more than the pending udhaar
                  </p>
                  <p className="mt-1 text-[13px]">
                    {previewValidation.customer?.name} owes{' '}
                    {formatINR(previewValidation.balance)} right now. Confirm only if this is an advance.
                  </p>
                  <label className="mt-2 flex items-start gap-2 text-[13px] font-semibold">
                    <input
                      type="checkbox"
                      checked={allowOverpay}
                      onChange={(event) => setAllowOverpay(event.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-amber-400 text-brand-700 focus:ring-brand-200"
                    />
                    Record it anyway
                  </label>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={
                    !previewComplete || Boolean(previewValidation?.overpay && !allowOverpay)
                  }
                  className="btn-primary flex-1"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {review.draft.type === 'repayment' ? 'Confirm repayment' : 'Confirm transaction'}
                </button>
                <button type="button" onClick={() => setPreviewMode('edit')} className="btn-secondary">
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit details
                </button>
                <button type="button" onClick={startOver} className="btn-ghost">
                  <X className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </>
          )}
        </section>
      )}

      <section aria-labelledby="conversation-heading" className="card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-900 text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="conversation-heading" className="section-title">
                Conversation
              </h2>
              <p className="subtle">Everything stays on this device</p>
            </div>
          </div>
          <span className="chip bg-brand-50 text-brand-800 ring-brand-100">
            {languageOption(lang).label}
          </span>
        </div>

        <div
          ref={feedRef}
          className="mt-3 max-h-[320px] space-y-2.5 overflow-y-auto pr-1"
          aria-live="polite"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex gap-2',
                message.role === 'user' ? 'justify-end' : 'justify-start',
              )}
            >
              {message.role === 'assistant' && (
                <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              <p
                className={cn(
                  'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  message.role === 'user'
                    ? 'rounded-br-md bg-brand-900 text-white'
                    : message.tone === 'success'
                      ? 'rounded-bl-md bg-emerald-50 text-emerald-900 ring-1 ring-emerald-100'
                      : message.tone === 'error'
                        ? 'rounded-bl-md bg-rose-50 text-rose-800 ring-1 ring-rose-100'
                        : message.tone === 'question'
                          ? 'rounded-bl-md bg-amber-50 text-amber-900 ring-1 ring-amber-100'
                          : 'rounded-bl-md bg-page text-ink ring-1 ring-line',
                )}
              >
                {message.text}
              </p>
            </div>
          ))}
        </div>

        <form onSubmit={handleManualSubmit} className="mt-3 border-t border-line pt-3">
          <label htmlFor="manual-entry" className="label flex items-center gap-1.5">
            <Keyboard className="h-4 w-4 text-brand-700" aria-hidden="true" />
            Type instead
          </label>
          <div className="flex gap-2">
            <input
              id="manual-entry"
              ref={manualInputRef}
              value={manualText}
              onChange={(event) => setManualText(event.target.value)}
              placeholder={EXAMPLE_COMMANDS[lang][0]}
              autoComplete="off"
              className="field"
            />
            <button
              type="submit"
              aria-label="Read typed entry"
              disabled={!manualText.trim()}
              className="btn-primary shrink-0 px-4"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-muted">
            Works even when the microphone is blocked or speech recognition is unsupported by the
            browser.
          </p>
        </form>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Today's figures">
        {[
          { label: "Today's sales", value: formatINR(summary.todaySales), tone: 'text-brand-800' },
          { label: "Today's expenses", value: formatINR(summary.todayExpenses), tone: 'text-accent-dark' },
          { label: 'Sales − expenses', value: formatINR(summary.todayNet), tone: 'text-ink' },
          { label: 'Udhaar pending', value: formatINR(summary.totalOutstanding), tone: 'text-ink' },
        ].map((item) => (
          <div key={item.label} className="card p-3.5">
            <p className="text-[11px] font-semibold text-muted">{item.label}</p>
            <p className={cn('mt-1 text-lg font-extrabold tabular-nums', item.tone)}>{item.value}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
