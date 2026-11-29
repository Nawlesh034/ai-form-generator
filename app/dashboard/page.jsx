import { FileText, Keyboard, Mic, Sparkles } from 'lucide-react'
import FormList from './_components/FormList'

function Dashboard() {
  return (
    <main className="min-h-screen bg-slate-50/70 px-5 py-8 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header>
          <div>
            <p className="mb-1 text-sm font-medium text-indigo-600">AI Form Builder</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Create, manage, and review your forms.</p>
          </div>
        </header>

        <section className="relative mt-8 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-purple-800 p-6 text-white shadow-lg shadow-indigo-900/10 sm:p-9">
          <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-14 h-52 w-52 rounded-full border border-white/10" />
          <div className="relative max-w-2xl">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <Mic className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your next form starts with a voice.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
              Say what you want to ask. AI turns your description into a structured form you can review and edit.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-indigo-100 sm:text-sm">
              <span className="inline-flex items-center gap-2"><Mic className="h-4 w-4" /> Speak naturally</span>
              <span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4" /> Generate with AI</span>
              <span className="inline-flex items-center gap-2"><FileText className="h-4 w-4" /> Review and publish</span>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white ring-1 ring-white/15 sm:text-sm">
              <Keyboard className="h-4 w-4" /> Start talking anywhere: <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">Alt</kbd> + <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">Shift</kbd> + <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono">V</kbd>
            </p>
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Your forms</h2>
              <p className="mt-1 text-sm text-slate-500">Pick up where you left off.</p>
            </div>
          </div>
          <FormList />
        </section>
      </div>
    </main>
  )
}

export default Dashboard
