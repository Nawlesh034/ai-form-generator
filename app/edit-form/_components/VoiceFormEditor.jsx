"use client"

import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

function parseVoiceCommand(rawCommand) {
  const command = rawCommand.trim().replace(/[.!?]+$/, '')
  const cleanTarget = (target) => target.replace(/^(?:field\s+)?/i, '').replace(/\s+field$/i, '').trim()
  let match

  match = command.match(/^(?:change|set|rename)\s+(?:the\s+)?form\s+title\s+to\s+(.+)$/i)
  if (match) return { type: 'title', value: match[1].trim() }
  match = command.match(/^(?:change|set|rename)\s+(?:the\s+)?(?:form\s+)?(?:description|subtitle|subheading)\s+to\s+(.+)$/i)
  if (match) return { type: 'subheading', value: match[1].trim() }

  match = command.match(/^(?:make|mark|set)\s+(?:the\s+)?(.+?)\s+(?:optional|not required)$/i)
  if (match) return { type: 'required', target: cleanTarget(match[1]), required: false }
  match = command.match(/^(?:make|mark|set)\s+(?:the\s+)?(.+?)\s+(?:required|mandatory)$/i)
  if (match) return { type: 'required', target: cleanTarget(match[1]), required: true }

  match = command.match(/^change\s+label\s+of\s+(.+?)\s+to\s+(.+)$/i)
  if (match) return { type: 'rename-field', target: match[1].trim(), value: match[2].trim() }
  match = command.match(/^(?:rename|change)\s+(?:the\s+)?(?:field\s+)?(.+?)\s+(?:label\s+)?(?:to|as)\s+(.+)$/i)
  if (match) return { type: 'rename-field', target: match[1].replace(/\s+label$/i, '').trim(), value: match[2].trim() }

  match = command.match(/^(?:please\s+)?add\s+(?:a\s+)?(?:(required|optional)\s+)?(?:(text|email|phone|number|date|dropdown|select|checkbox|radio|paragraph|long answer)\s+)?(?:field\s+)?(?:called|named)?\s*(.+)$/i)
  if (match) {
    return {
      type: 'add-field',
      required: match[1]?.toLowerCase() !== 'optional',
      fieldType: match[2]?.toLowerCase() || 'text',
      value: match[3].replace(/^(?:called|named)\s+/i, '').trim(),
    }
  }

  match = command.match(/^(?:delete|remove)\s+(?:the\s+)?(?:field\s+)?(.+)$/i)
  if (match) return { type: 'delete-field', target: cleanTarget(match[1]) }

  // Common Hinglish commands, transcribed in Latin script by en-IN speech recognition.
  match = command.match(/^form\s+(?:ka\s+)?title\s+(?:ko\s+)?(.+?)\s+(?:karo|kar\s+do)$/i)
  if (match) return { type: 'title', value: match[1].trim() }
  match = command.match(/^form\s+(?:ka\s+)?(?:description|subheading)\s+(?:ko\s+)?(.+?)\s+(?:karo|kar\s+do)$/i)
  if (match) return { type: 'subheading', value: match[1].trim() }
  match = command.match(/^(.+?)\s+(?:ko\s+)?(?:required|mandatory)\s+(?:karo|kar\s+do|bana\s+do)$/i)
  if (match) return { type: 'required', target: cleanTarget(match[1]), required: true }
  match = command.match(/^(.+?)\s+(?:ko\s+)?optional\s+(?:karo|kar\s+do|bana\s+do)$/i)
  if (match) return { type: 'required', target: cleanTarget(match[1]), required: false }
  match = command.match(/^(?:(required|required\s+wala|optional)\s+)?(?:(text|email|phone|number|date|dropdown|select)\s+)?field\s+(.+?)\s+add\s+karo$/i)
  if (match) return {
    type: 'add-field',
    required: match[1]?.toLowerCase() !== 'optional',
    fieldType: match[2]?.toLowerCase() || 'text',
    value: match[3].trim(),
  }
  match = command.match(/^(.+?)\s+(?:field\s+)?(?:delete|remove)\s+karo$/i)
  if (match) return { type: 'delete-field', target: cleanTarget(match[1]) }
  match = command.match(/^(.+?)\s+ko\s+(.+?)\s+(?:naam\s+)?(?:do|kar\s+do)$/i)
  if (match) return { type: 'rename-field', target: cleanTarget(match[1]), value: match[2].trim() }
  return null
}

export default function VoiceFormEditor({ onCommand }) {
  const [open, setOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [supported, setSupported] = useState(true)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [typedCommand, setTypedCommand] = useState('')
  const recognitionRef = useRef(null)
  const keepListeningRef = useRef(false)
  const restartTimerRef = useRef(null)

  useEffect(() => {
    setSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
    return () => {
      keepListeningRef.current = false
      clearTimeout(restartTimerRef.current)
      recognitionRef.current?.stop()
    }
  }, [])

  const applyCommand = (rawCommand) => {
    const parsed = parseVoiceCommand(rawCommand)
    if (!parsed) {
      toast.error('I did not recognize that edit. Try one of the example commands.')
      return
    }
    const result = onCommand(parsed)
    if (result && typeof result.then === 'function') result.catch(() => toast.error('Could not apply that voice edit.'))
    else if (result) toast.success(result)
  }

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setSupported(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.lang = 'en-IN'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onstart = () => setListening(true)
    recognition.onend = () => {
      setListening(false)
      if (!keepListeningRef.current) return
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
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        keepListeningRef.current = false
        setListening(false)
        toast.error('Allow microphone access to edit by voice.')
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        keepListeningRef.current = false
        toast.error('Voice editing stopped. You can enter a command below.')
      }
    }
    recognition.onresult = (event) => {
      let interim = ''
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (result.isFinal) {
          const spoken = result[0].transcript.trim()
          setTranscript((current) => `${current}${current ? '\n' : ''}${spoken}`)
          setInterimTranscript('')
          applyCommand(spoken)
        } else {
          interim += result[0].transcript
        }
      }
      setInterimTranscript(interim)
    }
    keepListeningRef.current = true
    try {
      recognition.start()
    } catch {
      keepListeningRef.current = false
      toast.error('Could not start voice input. Please try again.')
    }
  }

  const stopListening = () => {
    keepListeningRef.current = false
    clearTimeout(restartTimerRef.current)
    recognitionRef.current?.stop()
  }

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) stopListening()
    setOpen(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex gap-2"><Mic className="h-4 w-4" /> Voice edit</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit your form by voice</DialogTitle>
          <DialogDescription>Speak one change at a time. Each recognized command is applied to this form.</DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-slate-50 p-4 text-sm text-slate-700">
          <p className="mb-2 inline-flex items-center gap-2 font-medium"><Sparkles className="h-4 w-4 text-indigo-600" /> Try saying:</p>
          <ul className="space-y-1 text-slate-600">
            <li>“Make Student email required”</li>
            <li>“Rename Student email to Parent email”</li>
            <li>“Add a required phone field called Phone number”</li>
            <li>“Change form title to Student registration”</li>
            <li>“Remove Phone number”</li>
          </ul>
          <p className="mt-2 text-xs text-slate-500">Hinglish: “Student email ko required karo”, “Form ka title Admission 2026 karo”, or “Required phone field Guardian phone add karo”.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={listening ? 'destructive' : 'default'} onClick={listening ? stopListening : startListening} className="gap-2">
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {listening ? 'Stop listening' : 'Start listening'}
          </Button>
          <span className="self-center text-xs text-slate-500" aria-live="polite">
            {listening ? 'Listening continuously; speak a command whenever you are ready.' : supported ? 'Voice commands apply as soon as each phrase is recognized.' : 'Speech recognition is unavailable in this browser.'}
          </span>
        </div>

        {(transcript || interimTranscript) && <div className="max-h-28 overflow-y-auto whitespace-pre-line rounded-lg border p-3 text-sm text-slate-600" aria-live="polite">{transcript}{transcript && interimTranscript ? '\n' : ''}<span className="text-slate-400">{interimTranscript}</span></div>}

        <form onSubmit={(event) => { event.preventDefault(); if (typedCommand.trim()) { applyCommand(typedCommand); setTypedCommand('') } }} className="space-y-2">
          <Textarea value={typedCommand} onChange={(event) => setTypedCommand(event.target.value)} rows={2} placeholder="Or type a command, e.g. Make Student email required" />
          <div className="flex justify-end"><Button type="submit" variant="secondary" disabled={!typedCommand.trim()}>Apply command</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
