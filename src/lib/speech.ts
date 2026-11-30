import { useCallback, useEffect, useRef, useState } from 'react'

interface SpeechAlternative {
  transcript: string
  confidence: number
}

interface SpeechResult {
  isFinal: boolean
  length: number
  [index: number]: SpeechAlternative
}

interface SpeechResultList {
  length: number
  [index: number]: SpeechResult
}

interface SpeechResultEvent {
  resultIndex: number
  results: SpeechResultList
}

interface SpeechErrorEvent {
  error: string
  message?: string
}

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: ((event: SpeechErrorEvent) => void) | null
  onend: (() => void) | null
}

type RecognitionConstructor = new () => Recognition

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor
    webkitSpeechRecognition?: RecognitionConstructor
  }
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null
}

export function speechErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Allow microphone access in your browser settings and try again, or type the entry below.'
    case 'no-speech':
      return 'I did not hear anything. Tap the mic and speak a little closer.'
    case 'audio-capture':
      return 'No microphone was found. Connect a microphone, or type the entry below.'
    case 'network':
      return 'Speech recognition needs an internet connection in this browser. You can type the entry below instead.'
    case 'language-not-supported':
      return 'This browser does not support speech recognition for the selected language. Try another language, or type the entry below.'
    case 'aborted':
      return 'Listening stopped. Tap the mic to try again.'
    default:
      return 'Speech recognition ran into a problem. Please try again, or type the entry below.'
  }
}

export interface UseSpeechOptions {
  lang: string
  onResult: (text: string) => void
}

export function useSpeechRecognition({ lang, onResult }: UseSpeechOptions) {
  const [supported] = useState<boolean>(() => isSpeechRecognitionSupported())
  const [listening, setListening] = useState(false)
  const [finalText, setFinalText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const langRef = useRef(lang)
  langRef.current = lang
  const recognitionRef = useRef<Recognition | null>(null)
  const finalRef = useRef('')

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {
        /* ignore teardown errors */
      }
    }
  }, [])

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop()
    } catch {
      /* ignore stop errors */
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const start = useCallback(() => {
    const Constructor = getRecognitionConstructor()
    if (!Constructor) {
      setError(speechErrorMessage('language-not-supported'))
      return
    }

    try {
      recognitionRef.current?.abort()
    } catch {
      /* ignore */
    }

    const recognition = new Constructor()
    recognition.lang = langRef.current
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    finalRef.current = ''
    setFinalText('')
    setInterimText('')
    setError(null)

    recognition.onstart = () => setListening(true)

    recognition.onresult = (event) => {
      let interim = ''
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) finalRef.current = `${finalRef.current} ${transcript}`.trim()
        else interim += transcript
      }
      setFinalText(finalRef.current)
      setInterimText(interim.trim())
    }

    recognition.onerror = (event) => {
      setError(speechErrorMessage(event.error))
    }

    recognition.onend = () => {
      setListening(false)
      setInterimText('')
      const text = finalRef.current.trim()
      if (text) onResultRef.current(text)
    }

    recognitionRef.current = recognition

    try {
      recognition.start()
    } catch {
      setError('Could not start the microphone. Close other apps using it and try again, or type the entry below.')
    }
  }, [])

  return {
    supported,
    listening,
    finalText,
    interimText,
    error,
    start,
    stop,
    clearError,
  }
}

/** Reads a confirmation aloud in the active language, when the browser supports it. */
export function speakText(text: string, lang: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.rate = 0.95
    const voices = window.speechSynthesis.getVoices()
    const languageRoot = lang.split('-')[0]
    const voice = voices.find((candidate) => candidate.lang.replace('_', '-').startsWith(languageRoot))
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  } catch {
    /* speech output is optional */
  }
}
