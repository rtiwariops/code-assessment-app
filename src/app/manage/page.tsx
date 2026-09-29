'use client'

import { useState, useEffect, useCallback } from 'react'

const ALL_LANGUAGES = [
  { id: 'python', name: 'Python' },
  { id: 'javascript', name: 'JavaScript' },
  { id: 'java', name: 'Java' },
  { id: 'cpp', name: 'C++' },
  { id: 'c', name: 'C' },
  { id: 'go', name: 'Go' },
  { id: 'scala', name: 'Scala' },
  { id: 'rust', name: 'Rust' },
  { id: 'swift', name: 'Swift' },
  { id: 'terraform', name: 'Terraform' },
]

interface Problem {
  id: string
  title: string
  prompt: string
  difficulty: 'easy' | 'medium' | 'hard'
  languages: string[]
  templates: Record<string, string>
  accessCode: string
  createdAt: string
}

const card = 'bg-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-800'
const input = 'w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all'
const btn = 'px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-400 hover:to-violet-500 text-white font-semibold shadow-lg shadow-purple-500/25 transition-all disabled:opacity-50'

export default function ManagePage() {
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [problems, setProblems] = useState<Problem[]>([])

  // create form
  const [title, setTitle] = useState('')
  const [prompt, setPrompt] = useState('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [langs, setLangs] = useState<string[]>(['python'])
  const [templates, setTemplates] = useState<Record<string, string>>({})
  const [accessCode, setAccessCode] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [copied, setCopied] = useState('')

  const fetchProblems = useCallback(async () => {
    const res = await fetch('/api/manage/problems')
    if (res.status === 401) { setAuthed(false); return }
    setAuthed(true)
    const data = await res.json()
    setProblems(data.problems || [])
  }, [])

  useEffect(() => { fetchProblems() }, [fetchProblems])

  const login = async () => {
    setLoginError('')
    const res = await fetch('/api/manage/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) { setPassword(''); fetchProblems() }
    else { const d = await res.json().catch(() => ({})); setLoginError(d.error || 'Login failed') }
  }

  const toggleLang = (id: string) =>
    setLangs((p) => (p.includes(id) ? p.filter((l) => l !== id) : [...p, id]))

  const create = async () => {
    setCreateError('')
    if (!title.trim() || !prompt.trim() || langs.length === 0) {
      setCreateError('Title, prompt, and at least one language are required.')
      return
    }
    setCreating(true)
    const res = await fetch('/api/manage/problems', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, prompt, difficulty, languages: langs, templates, accessCode }),
    })
    setCreating(false)
    if (res.ok) {
      setTitle(''); setPrompt(''); setDifficulty('medium'); setLangs(['python'])
      setTemplates({}); setAccessCode('')
      fetchProblems()
    } else {
      const d = await res.json().catch(() => ({})); setCreateError(d.error || 'Failed to create')
    }
  }

  const remove = async (id: string) => {
    await fetch(`/api/manage/problems?id=${id}`, { method: 'DELETE' })
    fetchProblems()
  }

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code)
    setCopied(code)
    setTimeout(() => setCopied(''), 1500)
  }

  if (authed === null) {
    return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-gray-500">Loading…</div>
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className={`${card} p-8 w-full max-w-sm`}>
          <h1 className="text-2xl font-bold text-white mb-1">Manager sign in</h1>
          <p className="text-gray-500 text-sm mb-6">Enter the manager password to author problems.</p>
          <input
            type="password" value={password} placeholder="Password"
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && login()}
            className={input} autoFocus
          />
          {loginError && <p className="text-red-400 text-sm mt-3">{loginError}</p>}
          <button onClick={login} className={`${btn} w-full mt-5`}>Sign in</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <span className="text-xl font-bold">MaximizeHire</span>
          <span className="text-gray-500 text-sm">· Problem Manager</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-10">
        {/* Create */}
        <section className={`${card} p-6`}>
          <h2 className="text-lg font-semibold mb-5">Create a problem</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Two Sum" className={input} />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1.5">Problem description (prompt)</label>
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6}
                placeholder="Describe the problem, examples, and constraints. Shown to the candidate."
                className={`${input} font-mono text-sm`} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Difficulty</label>
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)} className={input}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Access code (optional)</label>
                <input value={accessCode} onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                  placeholder="Auto-generated if blank" className={`${input} font-mono`} />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Languages the candidate may use</label>
              <div className="flex flex-wrap gap-2">
                {ALL_LANGUAGES.map((l) => (
                  <button key={l.id} onClick={() => toggleLang(l.id)}
                    className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${
                      langs.includes(l.id)
                        ? 'bg-purple-500/20 border-purple-500/50 text-purple-200'
                        : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600'
                    }`}>
                    {l.name}
                  </button>
                ))}
              </div>
            </div>
            {langs.length > 0 && (
              <details className="border border-gray-800 rounded-xl p-4">
                <summary className="text-sm text-gray-400 cursor-pointer">Starter code per language (optional)</summary>
                <div className="mt-4 space-y-4">
                  {langs.map((id) => (
                    <div key={id}>
                      <label className="block text-xs text-gray-500 mb-1">{ALL_LANGUAGES.find((l) => l.id === id)?.name}</label>
                      <textarea value={templates[id] || ''} rows={4}
                        onChange={(e) => setTemplates((p) => ({ ...p, [id]: e.target.value }))}
                        placeholder="Leave blank for an empty editor"
                        className={`${input} font-mono text-xs`} />
                    </div>
                  ))}
                </div>
              </details>
            )}
            {createError && <p className="text-red-400 text-sm">{createError}</p>}
            <button onClick={create} disabled={creating} className={btn}>
              {creating ? 'Creating…' : 'Create problem'}
            </button>
          </div>
        </section>

        {/* List */}
        <section>
          <h2 className="text-lg font-semibold mb-4">Your problems ({problems.length})</h2>
          {problems.length === 0 ? (
            <p className="text-gray-500 text-sm">No problems yet. Create one above.</p>
          ) : (
            <div className="space-y-3">
              {problems.map((p) => (
                <div key={p.id} className={`${card} p-5 flex items-start justify-between gap-4`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold">{p.title}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 capitalize">{p.difficulty}</span>
                    </div>
                    <p className="text-gray-500 text-sm truncate">{p.prompt}</p>
                    <p className="text-gray-600 text-xs mt-2">{p.languages.join(', ')}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <button onClick={() => copy(p.accessCode)}
                      className="font-mono text-sm px-3 py-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 hover:bg-purple-500/25">
                      {copied === p.accessCode ? 'Copied!' : `${p.accessCode} ⧉`}
                    </button>
                    <button onClick={() => remove(p.id)} className="text-xs text-gray-500 hover:text-red-400">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-gray-600 text-xs mt-4">
            Candidates go to <span className="text-gray-400">code.maximizehire.ai</span> and enter the access code to take that problem.
          </p>
        </section>
      </main>
    </div>
  )
}
