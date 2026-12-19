"use client"

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mic, MicOff, Loader2, Sparkles, WandSparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

export default function CreateForm() {
  const [isOpen, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [limitReached, setLimitReached] = useState(false)
  const [listening, setListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(true)
  const recognitionRef = useRef(null)
  const transcriptRef = useRef('')
  const valueRef = useRef('')
  const keepListeningRef = useRef(false)
  const restartTimerRef = useRef(null)
  const router = useRouter()

  useEffect(() => {
    setSpeechSupported(typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
    return () => {
      keepListeningRef.current = false
      clearTimeout(restartTimerRef.current)
      recognitionRef.current?.stop()
    }
  }, [])

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setSpeechSupported(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    transcriptRef.current = valueRef.current.trim()
    keepListeningRef.current = true
    recognition.lang = 'en-IN'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onstart = () => setListening(true)
    recognition.onend = () => {
      setListening(false)
      if (keepListeningRef.current) {
        restartTimerRef.current = setTimeout(() => {
          if (!keepListeningRef.current) return
          try {
            recognition.start()
          } catch {
            restartTimerRef.current = setTimeout(() => {
              if (keepListeningRef.current) startListening()
            }, 300)
          }
        }, 250)
      }
    }
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        keepListeningRef.current = false
        setListening(false)
        toast.error('Allow microphone access to use voice input.')
      }
      else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        keepListeningRef.current = false
        toast.error('Voice input stopped. You can keep editing the transcript.')
      }
    }
    recognition.onresult = (event) => {
      let interimText = ''
      let shouldGenerate = false
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const text = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          transcriptRef.current = `${transcriptRef.current}${transcriptRef.current ? ' ' : ''}${text.trim()}`
          if (/(?:\b(generate|create|make)\s+(the\s+)?form|\bform\s+(?:generate|create)\s+karo|\bform\s+bana(?:o|iye)?(?:\s+do)?|\bform\s+taiyaar\s+karo)\s*[.!?]*$/i.test(transcriptRef.current)) shouldGenerate = true
        }
        else interimText += text
      }
      if (shouldGenerate) {
        const requestedHinglish = /\bhinglish\b/i.test(transcriptRef.current)
        const description = transcriptRef.current
          .replace(/\b(generate|create|make)\s+(the\s+)?form\b|\bform\s+(?:generate|create)\s+karo\b|\bform\s+bana(?:o|iye)?(?:\s+do)?\b|\bform\s+taiyaar\s+karo\b/gi, ' ')
          .replace(/\b(?:in|mein|me)\s+hinglish\b|\bhinglish\s+(?:language\s+)?(?:mein|me)\b/gi, ' ')
          .replace(/\bhinglish\b/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/^(?:ki|toh|okay)\s+/i, '')
        const finalDescription = description || (requestedHinglish ? 'admission application form' : '')
        transcriptRef.current = finalDescription
        valueRef.current = finalDescription
        setValue(finalDescription)
        keepListeningRef.current = false
        clearTimeout(restartTimerRef.current)
        recognition.stop()
        createForm(finalDescription, requestedHinglish ? 'hinglish' : undefined)
        return
      }
      const nextValue = `${transcriptRef.current}${interimText ? `${transcriptRef.current ? ' ' : ''}${interimText}` : ''}`
      valueRef.current = nextValue
      setValue(nextValue)
    }
    try {
      recognition.start()
    } catch {
      setListening(false)
      toast.error('Could not start voice input. Please try again or type your description.')
    }
  }

  const toggleListening = () => {
    if (listening) {
      keepListeningRef.current = false
      clearTimeout(restartTimerRef.current)
      recognitionRef.current?.stop()
      return
    }
    startListening()
  }

  useEffect(() => {
    const handleShortcut = (event) => {
      if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyV') {
        event.preventDefault()
        if (!isOpen) setOpen(true)
        if (!keepListeningRef.current) startListening()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  })

  const createForm = async (spokenDescription, requestedLanguage) => {
    if (typeof spokenDescription !== 'string') spokenDescription = valueRef.current
    if (!spokenDescription.trim()) {
      toast.error('Tell us what your form should collect first.')
      return
    }
    keepListeningRef.current = false
    clearTimeout(restartTimerRef.current)
    recognitionRef.current?.stop()
    setLoading(true)
    try {
      const response = await fetch('/api/forms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: spokenDescription.trim(), language: requestedLanguage || (/\bhinglish\b/i.test(spokenDescription) ? 'hinglish' : undefined) }),
      })
      const data = await response.json().catch(() => ({
        error: response.status === 504 ? 'Form generation took too long. Please try again.' : 'Could not create form. Please try again.',
      }))
      if (response.status === 403 && data?.error === 'limit_reached') setLimitReached(true)
      else if (data?.id) router.push(`/edit-form/${data.id}?published=1`)
      else toast.error(data?.error || 'Could not create form. Please try again.')
    } catch {
      toast.error('Something went wrong. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  const openDialog = () => {
    setLimitReached(false)
    valueRef.current = ''
    setValue('')
    setOpen(true)
  }

  return (
    <>
      <Button onClick={openDialog} className="w-full gap-2 rounded-xl px-5 shadow-sm">
        <WandSparkles className="h-4 w-4" /> Create with AI
      </Button>
      <Dialog open={isOpen} onOpenChange={(open) => {
        if (!open) {
          keepListeningRef.current = false
          clearTimeout(restartTimerRef.current)
          recognitionRef.current?.stop()
        }
        setOpen(open)
      }}>
        <DialogContent className="sm:max-w-xl rounded-2xl p-0 overflow-hidden">
          <div className="bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 px-6 py-7 text-white">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-left text-2xl font-semibold text-white">Speak your form into existence</DialogTitle>
              <DialogDescription className="mt-1 text-left text-sm text-indigo-100">Describe what you want to learn from people. AI will shape it into a form.</DialogDescription>
            </DialogHeader>
          </div>

          <div className="space-y-4 p-6">
            {limitReached ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-medium">You’ve reached the 3-form limit on the free plan.</p>
                <Link href="/dashboard/upgrade" className="mt-2 inline-block font-medium text-indigo-700 underline">Upgrade to create more forms</Link>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">What should your form ask?</p>
                    <p className="text-xs text-slate-500">Describe your form, then say “generate form” or “Hinglish form generate karo”.</p>
                  </div>
                  <Button type="button" variant={listening ? 'destructive' : 'outline'} onClick={toggleListening} className={`shrink-0 gap-2 rounded-full ${listening ? 'animate-pulse' : ''}`}>
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {listening ? 'Stop' : 'Speak'}
                  </Button>
                </div>
                <Textarea
                  value={value}
                  onChange={(event) => {
                    transcriptRef.current = event.target.value
                    valueRef.current = event.target.value
                    setValue(event.target.value)
                  }}
                  rows={5}
                  placeholder="Tap Speak and describe your form, or type your ideas here…"
                  className="resize-none rounded-xl border-slate-200 bg-slate-50/70 focus-visible:bg-white"
                />
                <div className="flex min-h-5 items-center gap-2 text-xs text-slate-500" aria-live="polite">
                  {listening ? <><span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /> Listening continuously. Say “generate form” or “Hinglish form generate karo” when you are ready.</> : !speechSupported ? 'Voice input is not available in this browser. You can type your description instead.' : 'Your transcript stays editable before you generate.'}
                </div>
              </>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              {!limitReached && <Button onClick={() => createForm()} disabled={loading || !value.trim()} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : <><Sparkles className="h-4 w-4" /> Generate form</>}
              </Button>}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
